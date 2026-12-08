# Backlog

Known work on the Courses platform, oldest-risk first. This file is a cache: check the code and the Firebase console before trusting any "current state" here.

## Functions

- **Five deployed functions are still on Node 12**: `assignReview`, `resignReview`, `checkForUnreviewedSubmissions`, `completeCourse` and `sanity`. Node 12 is decommissioned, so they keep running but can't be redeployed until they move to Node 22. `sanity` needs its Sanity settings (`NX_SANITY_*`) moved to Firebase secrets/params first; the others need a test pass in the emulators.
- **Exported but never deployed**: `addUniqueNumberToUser`, `addUniqueNumberToAllUsers`, `calculateCompletedResignedReviews`, `initStatsCollection`, `calStatsOnWriteSubmissions`, `calStatsOnWriteReviews`, `calStatsOnWriteCourses`, `statsActiveUserIncrease`, `statsActiveUserDecrease`. Decide for each whether to deploy (after testing; the stats ones crash on an empty `stats` collection) or delete.
- **No cleanup policy for old function images in `europe-west1`.** Each functions deploy leaves a container image in Artifact Registry, and they accumulate at a small storage cost; firebase-tools warns about it on deploy. Setting a cleanup policy (`firebase functions:artifacts:setpolicy`) is the project owner's decision, since the project is shared.
- **`nx deploy firebase-api` deploys everything** (`--only functions,firestore:rules,storage`), including the functions above and the rules files. Make it deploy by name, as in the README, before anyone uses it.
- **Account deletion depends on a Firebase Extension that is going away.** The `delete-user-data` extension (function `ext-delete-user-data-clearData`) is live and required: when an account is deleted it removes `users/{uid}` in Firestore (with its subcollections) and `users/{uid}/` in Storage. Firebase Extensions shut down in March 2027, so replace it with our own Auth `onDelete` function, tested in the emulators, and uninstall the extension once that is deployed. Do this before the end of March 2027. The new function should also remove what the extension misses, such as the mentor-side copies of a student's reviews (`users/{mentorUid}/reviews/{id}`, written in `review.ts`).
- The `auth-mailchimp-sync` extension was uninstalled on 2026-12-08. It had been failing (invalid API key) and Mailchimp is no longer used.

## Sign-up

- **Local config points at a dev project that no longer exists** (`openmined-org-dev` in `.local.env` and `.firebaserc`). Point local work at the emulators with a `demo-` project ID instead.
- **Firebase JS SDK 7.x and reactfire 2** are long out of support. Upgrading touches about 36 files; plan it as its own project.

## Deploys

- **No working CI.** The workflows in `.github/workflows` target Node 12 and a dev project that no longer exists, and are disabled. Replace them with a build check on pull requests and a manually triggered deploy. Until then, deploy by hand as the README describes.
- **Branch protection requires `Deploy Courses Development`**, from a disabled workflow, which never runs, so every merge needs an admin bypass. Swap it for the new build check when it exists. (The other required check, `WIP`, comes from the WIP GitHub App and does run.)
