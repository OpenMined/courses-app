// fetchImage with Node's https module mocked: no network.
// Run from the repo root: yarn jest --config apps/firebase-api/jest.unit.config.js
import { EventEmitter } from 'events';

let scenario: (request: any, respond: (r: any) => void) => void;
const getCalls: any[] = [];

jest.mock('https', () => ({
  __esModule: true,
  default: {
    get: (url: string, options: any, callback: (r: any) => void) => {
      const request: any = new EventEmitter();
      request.destroyed = false;
      request.destroy = () => (request.destroyed = true);
      getCalls.push({ url, options });
      setImmediate(() => scenario(request, callback));
      return request;
    },
  },
}));

import { fetchImage } from './video-thumbnail';

const response = (statusCode: number, contentType: string) => {
  const r: any = new EventEmitter();
  r.statusCode = statusCode;
  r.headers = { 'content-type': contentType };
  r.resume = jest.fn();
  return r;
};

beforeEach(() => (getCalls.length = 0));

describe('fetchImage', () => {
  it('returns the body of a 200 response, with a timeout set', async () => {
    scenario = (_, respond) => {
      const r = response(200, 'image/jpeg');
      respond(r);
      r.emit('data', Buffer.from('ab'));
      r.emit('data', Buffer.from('cd'));
      r.emit('end');
    };
    const image = await fetchImage('https://i.ytimg.com/vi/x/hqdefault.jpg');
    expect(image).toEqual({ status: 200, contentType: 'image/jpeg', body: Buffer.from('abcd') });
    expect(getCalls[0].options.timeout).toBeGreaterThan(0);
  });

  it('returns the status of a non-200 response without reading it', async () => {
    let r: any;
    scenario = (_, respond) => {
      r = response(404, 'text/html');
      respond(r);
    };
    const image = await fetchImage('https://i.ytimg.com/vi/x/maxresdefault.jpg');
    expect(image.status).toBe(404);
    expect(image.body.length).toBe(0);
    expect(r.resume).toHaveBeenCalled();
  });

  it('gives up on a body over 2 MB', async () => {
    let request: any;
    scenario = (req, respond) => {
      request = req;
      const r = response(200, 'image/jpeg');
      respond(r);
      r.emit('data', Buffer.alloc(1024 * 1024));
      r.emit('data', Buffer.alloc(1024 * 1024));
      r.emit('data', Buffer.alloc(1));
      r.emit('end');
    };
    expect(await fetchImage('https://i.ytimg.com/vi/x/hqdefault.jpg')).toBeNull();
    expect(request.destroyed).toBe(true);
  });

  it('gives up on a timeout', async () => {
    let request: any;
    scenario = (req) => {
      request = req;
      req.emit('timeout');
    };
    expect(await fetchImage('https://i.ytimg.com/vi/x/hqdefault.jpg')).toBeNull();
    expect(request.destroyed).toBe(true);
  });

  it('gives up when the whole fetch takes too long, even if data keeps trickling in', async () => {
    let request: any;
    let trickle: any;
    scenario = (req, respond) => {
      request = req;
      const r = response(200, 'image/jpeg');
      respond(r);
      // A byte every 5 ms never trips the idle timeout
      trickle = setInterval(() => r.emit('data', Buffer.from('x')), 5);
    };
    const image = await fetchImage('https://i.ytimg.com/vi/x/hqdefault.jpg', 30);
    clearInterval(trickle);
    expect(image).toBeNull();
    expect(request.destroyed).toBe(true);
  });

  it('resolves once even if events keep arriving after it gave up', async () => {
    scenario = (req, respond) => {
      const r = response(200, 'image/jpeg');
      respond(r);
      req.emit('timeout');
      r.emit('data', Buffer.from('late'));
      r.emit('end');
    };
    expect(await fetchImage('https://i.ytimg.com/vi/x/hqdefault.jpg')).toBeNull();
  });

  it('gives up on a network error', async () => {
    scenario = (req) => req.emit('error', new Error('ECONNRESET'));
    expect(await fetchImage('https://i.ytimg.com/vi/x/hqdefault.jpg')).toBeNull();
  });
});
