import admin from 'firebase-admin';
import { logger } from 'firebase-functions';

import { sendEmailIfTrusted } from './email';

// The submission document is written by the student, so only plain ids go
// into the email's link: the course comes from the document path, and the
// part and attempt must look like the ids the app writes.
const PLAIN_ID = /^[A-Za-z0-9_-]{1,64}$/;

const linkData = (courseId: string, submission) => {
  const part = submission.part;
  const attempt = submission.attempt;
  if (typeof part !== 'string' || !PLAIN_ID.test(part)) return null;
  if (!Number.isInteger(attempt) || attempt < 1 || attempt > 99) return null;
  if (!PLAIN_ID.test(courseId)) return null;
  return { course: courseId, part, attempt };
};

export const onCourseSubmissionUpdate = async (change, context) => {
  const oldData = change.before.data();
  const newData = change.after.data();

  if (
    !oldData.review_content &&
    !oldData.status &&
    newData.review_content &&
    newData.status
  ) {
    await admin
      .auth()
      .getUser(context.params.userId)
      .then(async (user) => {
        const dbUser = await admin
          .firestore()
          .collection('users')
          .doc(context.params.userId)
          .get();
        const dbUserData = dbUser.data();

        if (
          !dbUserData.notification_preferences ||
          (dbUserData.notification_preferences &&
            dbUserData.notification_preferences.includes('project_reviews'))
        ) {
          const data = linkData(context.params.courseId, newData);
          if (!data) {
            logger.info('Skipped review email: unexpected submission ids', {
              uid: user.uid,
            });
            return { status: 'Filter not met' };
          }

          if (newData.status === 'passed') {
            return sendEmailIfTrusted('receivePassedReview', user, { data });
          } else if (newData.status === 'failed') {
            return sendEmailIfTrusted('receiveFailedReview', user, { data });
          }
        } else {
          return { status: 'Filter not met' };
        }
      });
  }

  return { status: 'Filter not met' };
};
