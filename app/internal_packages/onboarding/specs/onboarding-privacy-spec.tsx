import React from 'react';
import ReactDOM from 'react-dom';
import OnboardingRoot from '../lib/onboarding-root';
import OnboardingStore from '../lib/onboarding-store';

describe('Onboarding privacy', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement('div');
    spyOn(OnboardingStore, 'page').andReturn('authenticate');
    spyOn(OnboardingStore, 'pageDepth').andReturn(1);
    spyOn(OnboardingStore, 'account').andReturn(null);
    spyOn(OnboardingStore, 'confirmServers').andReturn(false);
    spyOn(OnboardingStore, 'rejectedCertificates').andReturn([]);
    spyOn(OnboardingStore, 'listen').andReturn(() => {});
    spyOn(AppEnv, 'center');
    spyOn(AppEnv, 'displayWindow');
  });

  afterEach(() => ReactDOM.unmountComponentAtNode(host));

  it('uses local account setup for the legacy authenticate route', () => {
    ReactDOM.render(<OnboardingRoot />, host);
    expect(host.querySelector('webview')).toBe(null);
    expect(host.textContent).toContain('Connect an email account');
  });
});
