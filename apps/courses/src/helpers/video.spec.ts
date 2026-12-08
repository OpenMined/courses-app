import { videoThumbnailUrl } from './video';

describe('videoThumbnailUrl', () => {
  it('points at our own thumbnail route for a YouTube id', () => {
    expect(videoThumbnailUrl('-b0CQFr6xyA')).toBe('/video-thumbnail/-b0CQFr6xyA.jpg');
  });

  it.each([
    [''],
    ['short'],
    ['-b0CQFr6xyAX'],
    ['../../evil'],
    ['abc/def.ghi'],
    ['https://youtu.be/-b0CQFr6xyA'],
    [null],
    [undefined],
    [42],
  ])('returns null for %p', (video) => {
    expect(videoThumbnailUrl(video)).toBeNull();
  });
});
