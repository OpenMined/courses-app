// Profile photos are shown only when they were uploaded to our own Firebase
// Storage (users/{uid}/...). Accounts created with GitHub sign-in store their
// GitHub avatar URL, and showing it would make every visitor's browser fetch
// it from avatars.githubusercontent.com (profile pages are public). Those
// accounts see the default avatar until they upload a photo.
//
// photoURL is written by the account's owner, so the check parses the URL
// instead of comparing strings. The parser resolves "../", "%2e%2e",
// backslashes and stray tabs or newlines before we look at the path, and the
// object name must be a single path segment, so nothing can step out of our
// bucket.
const STORAGE_HOST = 'firebasestorage.googleapis.com';

export const ownAvatarFor = (url: unknown, bucket: string | undefined) => {
  if (typeof url !== 'string' || !bucket) return null;

  let u: URL;
  try {
    u = new URL(url);
  } catch (e) {
    return null;
  }

  if (u.protocol !== 'https:' || u.hostname !== STORAGE_HOST) return null;
  if (u.username || u.password || u.port || u.hash) return null;

  // getDownloadURL gives /v0/b/<bucket>/o/users%2F<uid>%2F<file>: the object
  // name is one segment, its slashes encoded as %2F.
  const prefix = `/v0/b/${bucket}/o/users%2F`;
  if (!u.pathname.startsWith(prefix)) return null;
  const objectName = u.pathname.slice(prefix.length);
  if (!objectName || /[/\\]/.test(objectName)) return null;

  return u.href;
};

export const ownAvatar = (url: unknown): string | null =>
  ownAvatarFor(url, process.env.NX_FIREBASE_STORAGE_BUCKET);
