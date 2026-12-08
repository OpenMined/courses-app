# Courses — contributor guidelines

How to build in this repo, for humans and AI tools alike. `README.md` covers how to run and deploy it; this file covers the conventions. `BACKLOG.md` holds known open work.

## This repo is public

Never commit credentials, keys, `.secret.*` files, internal hostnames or customer data. Server secrets live in Firebase (`firebase functions:secrets:set`), not in `.env` files. The `.env` files only hold the web app's public Firebase config.

## Changes

- Branch from `master` and open a pull request. Nothing reaches production without a reviewed PR and the owner's go-ahead to deploy.
- Keep each PR to one purpose. Note in its description what you tested and how.
- No AI attribution in commits or PRs.

## Privacy in the browser

The site only stores what it needs to work or what the visitor asked for (the Firebase sign-in session, editor drafts, the mentor-mode switch, the colour-mode setting, and the team's analytics opt-out flag), and its analytics are cookieless, so it needs no consent banner. Keep it that way:

- Don't load anything from another site when a page opens: no font CDNs, no hot-linked images, no script CDNs. Put fonts, images and libraries in `apps/courses/src/assets` and serve them from here. The allowed exceptions are Plausible (cookieless analytics), Firebase and Sanity (the app's own backend and content), Sentry (error reports only) and Cloudflare Turnstile (wherever the sign-up form appears, including the home page).
- Videos use `components/YouTubeVideo`, which loads the youtube-nocookie.com player only after the visitor presses play. Don't embed YouTube iframes directly. Its thumbnail comes from our own domain: a static file in `assets/video-thumbnails` (pass `thumbnail`), or else `/video-thumbnail/<id>.jpg`, served by the `videoThumbnail` function. Never point an image at i.ytimg.com or img.youtube.com. Once playing, YouTube's player contacts Google and stores data in the browser; the privacy policy must say so.
- Profile photos render through `ownAvatar` (`helpers/avatar.ts`), which shows only photos uploaded to our own Firebase Storage. GitHub avatar URLs saved at sign-up are not shown.
- Don't turn on Firebase Analytics, Performance Monitoring or Remote Config, or Sentry session tracking or tracing.

## Cloud Functions

- Functions run on Node 22, 1st gen, in `europe-west1`. Keep function names, regions and triggers stable: renaming a function creates a new one and leaves the old one running.
- Deploy functions **by name**, never with a bare `--only functions` (see README).
- Test in the emulators against a `demo-` project ID before deploying. Never point local tools at the production project to test.
- A function that uses a secret declares it in `runWith({ secrets })`.

## Sign-up

- New email/password accounts are created only by the `createAccount` function, after a server-side Turnstile check. Don't create accounts from the browser: client-side sign-up is switched off in Firebase Auth.
- Validation in `apps/firebase-api/src/app/signup.ts` mirrors the form's rules; change both together.

## Email

- All email goes through `sendEmail` in `apps/firebase-api/src/app/email.ts` (Resend, from `no-reply@openmined.org`, Reply-To `info@openmined.org`).
- Every email to a student goes through `sendEmailIfTrusted`, so unverified addresses never receive it. Don't call `sendEmail` with a user's address directly.
- Don't add another sending service; extend `email.ts`.
