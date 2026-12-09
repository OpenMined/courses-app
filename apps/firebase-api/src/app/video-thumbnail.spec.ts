// Run from the repo root: yarn jest --config apps/firebase-api/jest.unit.config.js
import { handleVideoThumbnail, FetchedImage } from './video-thumbnail';

const jpeg = (bytes = 'jpegdata'): FetchedImage => ({
  status: 200,
  contentType: 'image/jpeg',
  body: Buffer.from(bytes),
});
const missing: FetchedImage = { status: 404, contentType: 'text/html', body: Buffer.alloc(0) };

const mockRes = () => {
  const res: any = { headers: {}, statusCode: 0, body: undefined, ended: false };
  res.set = (k: string, v: string) => ((res.headers[k.toLowerCase()] = v), res);
  res.status = (s: number) => ((res.statusCode = s), res);
  res.send = (b: any) => ((res.body = b), (res.ended = true), res);
  res.end = () => ((res.ended = true), res);
  return res;
};

const call = async (
  path: string,
  fetcher: jest.Mock,
  method = 'GET',
  extra: { originalUrl?: string; query?: any } = {}
) => {
  const res = mockRes();
  await handleVideoThumbnail(
    { method, path, originalUrl: path, query: {}, ...extra },
    res,
    fetcher
  );
  return res;
};

describe('videoThumbnail', () => {
  it('serves the largest thumbnail with long CDN caching', async () => {
    const fetcher = jest.fn().mockResolvedValue(jpeg('max'));
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith('https://i.ytimg.com/vi/-b0CQFr6xyA/maxresdefault.jpg');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('image/jpeg');
    expect(res.headers['cache-control']).toBe('public, max-age=86400, s-maxage=2592000');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.body.toString()).toBe('max');
  });

  it('falls back to hqdefault when there is no maxres image', async () => {
    const fetcher = jest.fn().mockResolvedValueOnce(missing).mockResolvedValueOnce(jpeg('hq'));
    const res = await call('/video-thumbnail/dQw4w9WgXcQ.jpg', fetcher);
    expect(fetcher.mock.calls.map((c) => c[0])).toEqual([
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    ]);
    expect(res.statusCode).toBe(200);
    expect(res.body.toString()).toBe('hq');
  });

  it('answers 404, cached for a day at the CDN, when the video has no thumbnail', async () => {
    const fetcher = jest.fn().mockResolvedValue(missing);
    const res = await call('/video-thumbnail/AAAAAAAAAAA.jpg', fetcher);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(res.statusCode).toBe(404);
    expect(res.headers['cache-control']).toBe('public, max-age=3600, s-maxage=86400');
  });

  it.each([
    ['an upstream failure', null],
    ['an upstream 500', { status: 500, contentType: 'text/html', body: Buffer.alloc(0) }],
    ['an upstream 500 that carries a JPEG body', { status: 500, contentType: 'image/jpeg', body: Buffer.from('jpeg') }],
    ['a non-JPEG answer', { status: 200, contentType: 'text/html', body: Buffer.from('<html>') }],
    ['an empty body', { status: 200, contentType: 'image/jpeg', body: Buffer.alloc(0) }],
  ])('answers 502, not cached, on %s', async (_, upstream) => {
    const fetcher = jest.fn().mockResolvedValue(upstream);
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher);
    expect(res.statusCode).toBe(502);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toBeUndefined();
  });

  it.each([
    ['/video-thumbnail/short.jpg'],
    ['/video-thumbnail/-b0CQFr6xyAX.jpg'],
    ['/video-thumbnail/-b0CQFr6xy%2F.jpg'],
    ['/video-thumbnail/../../evil/xxxxxxxxxxx.jpg'],
    ['/video-thumbnail/-b0CQFr6xyA.png'],
    ['/video-thumbnail/-b0CQFr6xyA.jpg/extra'],
    ['/video-thumbnail/'],
    ['/other/-b0CQFr6xyA.jpg'],
    ['/video-thumbnail/-b0CQFr6xy.A.jpg'],
    ['/video-thumbnail/-b0CQFr6x.A.jpg'],
    ['/video-thumbnail/-b0CQFr6x/A.jpg'],
    ['/video-thumbnail/%2e%2e%2fabc.jpg'],
    ['/video-thumbnail/-b0CQFr6x%A.jpg'],
    ['/video-thumbnail/-b0CQFr6xy^.jpg'],
    ['/video-thumbnail/-b0CQFr6xy A.jpg'],
    ['/x/video-thumbnail/-b0CQFr6xyA.jpg'],
    ['video-thumbnail/-b0CQFr6xyA.jpg'],
    ['/video-thumbnail/-b0CQFr6xyAjpg'],
  ])('rejects %s without fetching anything', async (path) => {
    const fetcher = jest.fn();
    const res = await call(path, fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(404);
  });

  it.each([
    ['a query in the URL', { originalUrl: '/video-thumbnail/-b0CQFr6xyA.jpg?1', query: { 1: '' } }],
    ['an empty query', { originalUrl: '/video-thumbnail/-b0CQFr6xyA.jpg?', query: {} }],
    ['a parsed query only', { originalUrl: '/video-thumbnail/-b0CQFr6xyA.jpg', query: { v: '2' } }],
    ['a fragment in the URL', { originalUrl: '/video-thumbnail/-b0CQFr6xyA.jpg#x', query: {} }],
    ['an empty fragment', { originalUrl: '/video-thumbnail/-b0CQFr6xyA.jpg#', query: {} }],
  ])('answers a cached 404 without fetching for %s', async (_, extra) => {
    const fetcher = jest.fn().mockResolvedValue(jpeg());
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher, 'GET', extra);
    expect(fetcher).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(404);
    expect(res.headers['cache-control']).toBe('public, max-age=3600, s-maxage=86400');
  });

  it('still serves when there is no query at all', async () => {
    const fetcher = jest.fn().mockResolvedValue(jpeg());
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher, 'GET', {
      originalUrl: undefined,
      query: undefined,
    });
    expect(res.statusCode).toBe(200);
  });

  it.each([['POST'], ['PUT'], ['DELETE']])('rejects %s', async (method) => {
    const fetcher = jest.fn();
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher, method);
    expect(fetcher).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(405);
    expect(res.headers['allow']).toBe('GET, HEAD');
  });

  it('sends plain image/jpeg whatever parameters upstream added', async () => {
    const fetcher = jest.fn().mockResolvedValue({
      status: 200,
      contentType: 'image/jpeg; x=<script>',
      body: Buffer.from('jpeg'),
    });
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher);
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('image/jpeg');
  });

  it('treats a query in req.url as a query', async () => {
    const fetcher = jest.fn().mockResolvedValue(jpeg());
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher, 'GET', {
      originalUrl: undefined,
      query: undefined,
      url: '/video-thumbnail/-b0CQFr6xyA.jpg?',
    } as any);
    expect(fetcher).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(404);
  });

  it('treats a fragment in req.url like a query', async () => {
    const fetcher = jest.fn().mockResolvedValue(jpeg());
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher, 'GET', {
      originalUrl: undefined,
      query: undefined,
      url: '/video-thumbnail/-b0CQFr6xyA.jpg#',
    } as any);
    expect(fetcher).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(404);
  });

  it('answers HEAD like GET', async () => {
    const fetcher = jest.fn().mockResolvedValue(jpeg());
    const res = await call('/video-thumbnail/-b0CQFr6xyA.jpg', fetcher, 'HEAD');
    expect(res.statusCode).toBe(200);
  });
});
