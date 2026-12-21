import { IdentityStore } from '../src/flux/stores/identity-store';
import { makeRequest } from '../src/flux/mailspring-api-request';
import { AgentClient } from '../internal_packages/views/lib/agent/client';

describe('Identity server requests', function () {
  let sent: Headers[];

  beforeEach(function () {
    sent = [];
    spyOn(IdentityStore, 'identity').andReturn({ token: 'token' } as any);
    spyOn(AppEnv, 'getVersion').andReturn('2.0.1-1a2b3c4d');
    spyOn(window, 'fetch').andCallFake(async (url, init: RequestInit) => {
      sent.push(new Headers(init.headers));
      return new Response('{}', { status: 200 });
    });
  });

  it('refuse all identity API and cloud Views requests even with a stale identity', async function () {
    const client = new AgentClient(() => 'https://id.example');
    const calls = [
      () => makeRequest({ server: 'identity', method: 'GET', path: '/api/me' }),
      () => client.usage(),
      () => client.streamEvents('view-1', () => {}, new AbortController().signal),
    ];
    for (const call of calls) {
      let error: any = null;
      try {
        await call();
      } catch (err) {
        error = err;
      }
      expect(error).not.toBe(null);
      expect(error.message).toContain('disabled in Wellspring');
    }
    expect(sent.length).toBe(0);
  });
});
