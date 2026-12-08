// Profile photos are shown only when they were uploaded to our own Firebase
// Storage (users/{uid}/...). Accounts created with GitHub sign-in store their
// GitHub avatar URL, and showing it would make every visitor's browser fetch
// it from avatars.githubusercontent.com (profile pages are public). Those
// accounts see the default avatar until they upload a photo.
const OWN_STORAGE_PREFIX = `https://firebasestorage.googleapis.com/v0/b/${process.env.NX_FIREBASE_STORAGE_BUCKET}/o/users%2F`;

export const ownAvatar = (url?: string | null): string | null =>
  typeof url === 'string' && url.startsWith(OWN_STORAGE_PREFIX) ? url : null;
