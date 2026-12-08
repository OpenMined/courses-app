// Review emails ("Passed Review" / "Failed Review") only go to addresses we
// trust: verified ones, or the one an OAuth provider gave us. firebase-admin,
// firebase-functions and nodemailer are mocked, so no emulators are needed.
// Run from the repo root: yarn jest --config apps/firebase-api/jest.unit.config.js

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
import { hasTrustedEmail } from './email';

const passwordUser = (uid: string, emailVerified: boolean) => ({
  uid,
  email: `${uid}@example.com`,
  emailVerified,
  providerData: [{ providerId: 'password', email: `${uid}@example.com` }],
});

const oauthUser = (uid: string, email: string, providerEmail: string) => ({
  uid,
  email,
  emailVerified: false,
  providerData: [{ providerId: 'github.com', email: providerEmail }],
});

const submission = (status: 'passed' | 'failed', extra = {}) => ({
  status,
  review_content: 'Looks good',
  course: 'privacy-opportunity',
  part: 'part-1',
  attempt: 1,
  ...extra,
});

const run = (
  uid: string,
  status: 'passed' | 'failed' = 'passed',
  extra = {},
  courseId = 'privacy-opportunity'
) =>
  onCourseSubmissionUpdate(
    {
      before: { data: () => ({}) },
      after: { data: () => submission(status, extra) },
    },
    { params: { userId: uid, courseId } }
  );

const sentHtml = () => sendMail.mock.calls[0][0].html as string;

describe('review emails', () => {
  beforeEach(() => {
    sendMail.mockClear();
    logInfo.mockClear();
    for (const uid of ['verified', 'unverified', 'github', 'changed', 'linked', 'optedout']) {
      dbUsers[uid] = { notification_preferences: ['project_reviews'] };
    }
    authUsers.verified = passwordUser('verified', true);
    authUsers.unverified = passwordUser('unverified', false);
    authUsers.github = oauthUser('github', 'GitHub@example.com', 'github@example.com');
    // A GitHub sign-in that later changed its account email to another address
    authUsers.changed = oauthUser('changed', 'someone-else@example.com', 'changed@example.com');
    // A password sign-up with a made-up address that then linked GitHub
    // ("Link Account" in ManageAccount)
    authUsers.linked = {
      uid: 'linked',
      email: 'made-up@example.com',
      emailVerified: false,
      providerData: [
        { providerId: 'password', email: 'made-up@example.com' },
        { providerId: 'github.com', email: 'real-github@example.com' },
      ],
    };
    authUsers.optedout = passwordUser('optedout', true);
    dbUsers.optedout = { notification_preferences: [] };
  });

  it('sends a passed review to a verified address', async () => {
    await run('verified', 'passed');
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0].to).toBe('verified@example.com');
    expect(sendMail.mock.calls[0][0].subject).toBe('OpenMined Courses - Passed Review');
    expect(sentHtml()).toContain(
      'https://courses.openmined.org/courses/privacy-opportunity/project/part-1/1'
    );
  });

  it('sends a failed review to a verified address', async () => {
    await run('verified', 'failed');
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0].subject).toBe('OpenMined Courses - Failed Review');
  });

  it('sends to the address GitHub sign-in gave us', async () => {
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

  it('skips a GitHub account whose email was changed to an unverified address', async () => {
    await run('changed', 'passed');
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('skips an unverified password account that linked GitHub', async () => {
    await run('linked', 'passed');
    await run('linked', 'failed');
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('still respects the project_reviews preference', async () => {
    await run('optedout', 'passed');
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('sends nothing when the review was already recorded', async () => {
    await onCourseSubmissionUpdate(
      {
        before: { data: () => submission('passed') },
        after: { data: () => submission('passed', { review_content: 'y' }) },
      },
      { params: { userId: 'verified', courseId: 'privacy-opportunity' } }
    );
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('builds the link from the document path, not the submission field', async () => {
    await run('verified', 'passed', { course: 'evil"><a href="https://example.net' });
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sentHtml()).not.toContain('example.net');
    expect(sentHtml()).toContain('/courses/privacy-opportunity/project/part-1/1');
  });

  it('sends nothing when part or attempt is not a plain id', async () => {
    await run('verified', 'passed', { part: 'x"><img src=https://example.net/t.gif>' });
    await run('verified', 'passed', { attempt: '1/../../x' });
    expect(sendMail).not.toHaveBeenCalled();
  });
});

describe('hasTrustedEmail', () => {
  it('trusts a verified address', () => {
    expect(hasTrustedEmail(passwordUser('a', true) as any)).toBe(true);
  });
  it('does not trust an unverified password address', () => {
    expect(hasTrustedEmail(passwordUser('a', false) as any)).toBe(false);
  });
  it('trusts the provider address, ignoring case', () => {
    expect(hasTrustedEmail(oauthUser('a', 'A@Example.com', 'a@example.com') as any)).toBe(true);
  });
  it('does not trust a provider account whose email differs from the provider email', () => {
    expect(hasTrustedEmail(oauthUser('a', 'b@example.com', 'a@example.com') as any)).toBe(false);
  });
  it('does not trust a provider that gave no email', () => {
    expect(
      hasTrustedEmail({
        uid: 'a',
        email: 'a@example.com',
        emailVerified: false,
        providerData: [{ providerId: 'github.com' }],
      } as any)
    ).toBe(false);
  });
  it('does not trust a password account that linked a provider with another address', () => {
    expect(
      hasTrustedEmail({
        uid: 'a',
        email: 'bot@example.com',
        emailVerified: false,
        providerData: [
          { providerId: 'password', email: 'bot@example.com' },
          { providerId: 'github.com', email: 'real@example.com' },
        ],
      } as any)
    ).toBe(false);
  });
});
