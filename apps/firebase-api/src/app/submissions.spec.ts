// Review emails ("Passed Review" / "Failed Review") only go to addresses we
// trust: verified ones, or ones from an OAuth provider. Runs without the
// emulators: firebase-admin and nodemailer are mocked.

const sendMail = jest.fn().mockResolvedValue({});
const logInfo = jest.fn();

jest.mock('firebase-functions', () => ({
  logger: { info: (...args) => logInfo(...args), error: jest.fn() },
}));

jest.mock('nodemailer', () => ({
  __esModule: true,
  default: { createTransport: () => ({ sendMail }) },
}));

const authUsers: Record<string, any> = {};
const dbUsers: Record<string, any> = {};

jest.mock('firebase-admin', () => ({
  __esModule: true,
  default: {
    auth: () => ({ getUser: async (uid: string) => authUsers[uid] }),
    firestore: () => ({
      collection: () => ({
        doc: (uid: string) => ({ get: async () => ({ data: () => dbUsers[uid] }) }),
      }),
    }),
  },
}));

import { onCourseSubmissionUpdate } from './submissions';

const passwordUser = (uid: string, emailVerified: boolean) => ({
  uid,
  email: `${uid}@example.com`,
  emailVerified,
  providerData: [{ providerId: 'password' }],
});

const reviewed = (status: 'passed' | 'failed') => ({
  before: { data: () => ({}) },
  after: { data: () => ({ status, review_content: 'Looks good' }) },
});

const run = (uid: string, status: 'passed' | 'failed' = 'passed') =>
  onCourseSubmissionUpdate(reviewed(status), { params: { userId: uid } });

describe('review emails', () => {
  beforeEach(() => {
    sendMail.mockClear();
    logInfo.mockClear();
    for (const uid of ['verified', 'unverified', 'github', 'optedout']) {
      dbUsers[uid] = { notification_preferences: ['project_reviews'] };
    }
    authUsers.verified = passwordUser('verified', true);
    authUsers.unverified = passwordUser('unverified', false);
    authUsers.github = {
      uid: 'github',
      email: 'github@example.com',
      emailVerified: false,
      providerData: [{ providerId: 'github.com' }],
    };
    authUsers.optedout = passwordUser('optedout', true);
    dbUsers.optedout = { notification_preferences: [] };
  });

  it('sends a passed review to a verified address', async () => {
    await run('verified', 'passed');
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0].to).toBe('verified@example.com');
    expect(sendMail.mock.calls[0][0].subject).toBe('OpenMined Courses - Passed Review');
  });

  it('sends a failed review to a verified address', async () => {
    await run('verified', 'failed');
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0].subject).toBe('OpenMined Courses - Failed Review');
  });

  it('sends to an address that came from GitHub sign-in', async () => {
    await run('github', 'passed');
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it('skips an unverified password account', async () => {
    await run('unverified', 'passed');
    await run('unverified', 'failed');
    expect(sendMail).not.toHaveBeenCalled();
    expect(logInfo).toHaveBeenCalledTimes(2);
    expect(logInfo.mock.calls[0][0]).toMatch(/Skipped "receivePassedReview" email/);
  });

  it('still respects the project_reviews preference', async () => {
    await run('optedout', 'passed');
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('sends nothing when the review was already recorded', async () => {
    await onCourseSubmissionUpdate(
      {
        before: { data: () => ({ status: 'passed', review_content: 'x' }) },
        after: { data: () => ({ status: 'passed', review_content: 'y' }) },
      },
      { params: { userId: 'verified' } }
    );
    expect(sendMail).not.toHaveBeenCalled();
  });
});
