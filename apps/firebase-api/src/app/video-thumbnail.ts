import https from 'https';
import type { ClientRequest } from 'http';

// Serves YouTube video thumbnails from courses.openmined.org, so a visitor's
// browser never contacts YouTube before they choose to play a video. Hosting
// rewrites /video-thumbnail/<video id>.jpg to this function, and Hosting's CDN
// caches the responses. For ordinary requests YouTube is asked about each
// video up to once per 30 days per CDN edge, and again after each Hosting
// deploy (a release clears the CDN).
//
// It only ever fetches https://i.ytimg.com/vi/<id>/<size>.jpg for an 11-character
// YouTube video id, so it can't be used to fetch anything else. Requests with a
// query string (or a "#") get a cached 404: the CDN's cache key includes the query, so
// "?1", "?2"... would otherwise each run the function and refetch the image.
// maxInstances (index.ts) bounds what's left: random ids, and calls to the
// function's own cloudfunctions.net URL, which skip the CDN.

const THUMBNAIL_PATH = /^\/video-thumbnail\/([A-Za-z0-9_-]{11})\.jpg$/;
// Largest first: not every video has a maxresdefault image.
const SIZES = ['maxresdefault', 'hqdefault'];
const MAX_BYTES = 2 * 1024 * 1024;
// Idle timeout on the socket, and a total limit on the whole fetch
const TIMEOUT_MS = 5000;
const TOTAL_TIMEOUT_MS = 8000;

const CACHE_FOUND = 'public, max-age=86400, s-maxage=2592000';
const CACHE_MISSING = 'public, max-age=3600, s-maxage=86400';

export type FetchedImage = {
  status: number;
  contentType: string;
  body: Buffer;
} | null; // null: network error, timeout or too large

export const fetchImage = (
  url: string,
  totalTimeoutMs = TOTAL_TIMEOUT_MS
): Promise<FetchedImage> =>
  new Promise<FetchedImage>((done) => {
    let finished = false;
    // Declared before the timer that uses it; set just below
    let request: ClientRequest | undefined;
    const resolve = (value: FetchedImage) => {
      if (finished) return;
      finished = true;
      clearTimeout(totalTimer);
      done(value);
    };
    const totalTimer = setTimeout(() => {
      request?.destroy();
      resolve(null);
    }, totalTimeoutMs);
    request = https.get(url, { timeout: TIMEOUT_MS }, (response) => {
      const status = response.statusCode || 0;
      const contentType = String(response.headers['content-type'] || '');
      if (status !== 200) {
        response.resume();
        resolve({ status, contentType, body: Buffer.alloc(0) });
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      response.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_BYTES) {
          request?.destroy();
          resolve(null);
          return;
        }
        chunks.push(chunk);
      });
      response.on('end', () =>
        resolve({ status, contentType, body: Buffer.concat(chunks) })
      );
      response.on('error', () => resolve(null));
    });
    request.on('timeout', () => {
      request?.destroy();
      resolve(null);
    });
    request.on('error', () => resolve(null));
  });

export const handleVideoThumbnail = async (
  req: {
    method: string;
    path: string;
    url?: string;
    originalUrl?: string;
    query?: any;
  },
  res: any,
  fetcher: (url: string) => Promise<FetchedImage> = fetchImage
) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.set('Allow', 'GET, HEAD');
    res.status(405).end();
    return;
  }

  const hasQuery =
    /[?#]/.test(req.originalUrl || req.url || '') ||
    (!!req.query && Object.keys(req.query).length > 0);
  const match = hasQuery ? null : THUMBNAIL_PATH.exec(req.path);
  if (!match) {
    res.set('Cache-Control', CACHE_MISSING);
    res.status(404).end();
    return;
  }

  const id = match[1];
  for (const size of SIZES) {
    const image = await fetcher(`https://i.ytimg.com/vi/${id}/${size}.jpg`);

    if (image && image.status === 404) continue;

    if (
      !image ||
      image.status !== 200 ||
      !image.contentType.startsWith('image/jpeg') ||
      image.body.length === 0
    ) {
      // Don't let the CDN keep a failure
      res.set('Cache-Control', 'no-store');
      res.status(502).end();
      return;
    }

    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', CACHE_FOUND);
    res.set('X-Content-Type-Options', 'nosniff');
    res.status(200).send(image.body);
    return;
  }

  res.set('Cache-Control', CACHE_MISSING);
  res.status(404).end();
};
