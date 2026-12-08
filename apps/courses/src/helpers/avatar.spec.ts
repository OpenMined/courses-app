import { ownAvatarFor } from './avatar';

const BUCKET = 'openmined-org.appspot.com';
const HOST = 'https://firebasestorage.googleapis.com';
const BASE = `${HOST}/v0/b/${BUCKET}/o/users%2F`;
// The shape getDownloadURL returns for an upload by UploadAvatar
const OWN = `${BASE}abc123%2Favatar.png?alt=media&token=0b1c2d3e-4f50-6172-8394-a5b6c7d8e9f0`;
const EVIL = 'b/evil-bucket/o/pixel.png';

describe('ownAvatarFor', () => {
  it('accepts a getDownloadURL value for our bucket', () => {
    expect(ownAvatarFor(OWN, BUCKET)).toBe(OWN);
  });

  it('returns the parsed URL', () => {
    expect(ownAvatarFor(`${BASE}abc123%2Fa b.png?alt=media`, BUCKET)).toBe(
      `${BASE}abc123%2Fa%20b.png?alt=media`
    );
  });

  it('keeps a query that contains /../ on our object', () => {
    const url = `${BASE}abc123%2Favatar.png?alt=media&x=/../../../../${EVIL}`;
    const result = ownAvatarFor(url, BUCKET);
    expect(result).not.toBeNull();
    expect(new URL(result).pathname).toBe(`/v0/b/${BUCKET}/o/users%2Fabc123%2Favatar.png`);
  });

  it.each([
    ['../ segments', `${BASE}/../../../../${EVIL}`],
    ['../ inside the object name', `${BASE}abc/../../../../../${EVIL}`],
    ['%2e%2e segments', `${BASE}/%2e%2e/%2e%2e/%2e%2e/%2e%2e/${EVIL}`],
    ['%2E%2E segments', `${BASE}/%2E%2E/%2E%2E/%2E%2E/%2E%2E/${EVIL}`],
    ['mixed .%2E segments', `${BASE}/.%2E/%2e./.%2e/%2E./${EVIL}`],
    ['backslashes', `${BASE}\\..\\..\\..\\..\\b\\evil-bucket\\o\\pixel.png`],
    ['a tab inside a dot segment', `${BASE}/.\t./.\t./.\t./.\t./${EVIL}`],
    ['a newline inside a dot segment', `${BASE}/.\n./.\n./.\n./.\n./${EVIL}`],
    ['a second segment after the prefix', `${BASE}abc/x.png`],
    ['an empty object name', `${BASE}`],
    ['a fragment', `${OWN}#/../../../../${EVIL}`],
    ['another bucket', `${HOST}/v0/b/evil-bucket/o/users%2Fabc%2Fx.png`],
    ['a bucket with our name as a prefix', `${HOST}/v0/b/${BUCKET}.evil/o/users%2Fabc%2Fx.png`],
    ['a path outside users/', `${HOST}/v0/b/${BUCKET}/o/public%2Fx.png`],
    ['a host that extends ours', `https://firebasestorage.googleapis.com.evil.net/v0/b/${BUCKET}/o/users%2Fabc%2Fx.png`],
    ['userinfo before our host', `https://firebasestorage.googleapis.com@evil.net/v0/b/${BUCKET}/o/users%2Fabc%2Fx.png`],
    ['userinfo on our host', `https://user:pw@firebasestorage.googleapis.com/v0/b/${BUCKET}/o/users%2Fabc%2Fx.png`],
    ['a non-default port', `https://firebasestorage.googleapis.com:8443/v0/b/${BUCKET}/o/users%2Fabc%2Fx.png`],
    ['http', OWN.replace('https:', 'http:')],
    ['a GitHub avatar', 'https://avatars.githubusercontent.com/u/1?v=4'],
    ['javascript:', 'javascript:alert(1)'],
    ['data:', 'data:image/png;base64,iVBORw0KGgo='],
    ['an empty string', ''],
    ['not a URL', 'not a url'],
  ])('rejects %s', (_, url) => {
    expect(ownAvatarFor(url, BUCKET)).toBeNull();
  });

  it.each([[null], [undefined], [42], [{}]])('rejects a non-string (%p)', (url) => {
    expect(ownAvatarFor(url, BUCKET)).toBeNull();
  });

  it('rejects a non-string that stringifies to a valid URL', () => {
    expect(ownAvatarFor(new URL(OWN), BUCKET)).toBeNull();
    expect(ownAvatarFor({ toString: () => OWN }, BUCKET)).toBeNull();
  });

  it('rejects everything when no bucket is configured', () => {
    expect(ownAvatarFor(OWN, '')).toBeNull();
    expect(ownAvatarFor(OWN, undefined)).toBeNull();
    // Without the guard the prefix would name a bucket called "undefined"
    expect(ownAvatarFor(`${HOST}/v0/b/undefined/o/users%2Fabc%2Fx.png`, undefined)).toBeNull();
  });
});
