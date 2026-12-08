// YouTube video ids are 11 characters of [A-Za-z0-9_-]. The thumbnail is
// served from our own domain by the videoThumbnail function (Hosting rewrites
// /video-thumbnail/** to it), so the browser never contacts YouTube for it.
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export const videoThumbnailUrl = (video: unknown): string | null =>
  typeof video === 'string' && VIDEO_ID.test(video)
    ? `/video-thumbnail/${video}.jpg`
    : null;
