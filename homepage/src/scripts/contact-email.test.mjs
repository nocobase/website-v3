import assert from 'node:assert/strict';
import { test } from 'vitest';
import { buildTrackedMailto, parseCommercialMailto } from './contact-email.js';
import { canSendSnapshot, DEFAULT_ATTRIBUTION_ENDPOINT, sendConsultSnapshot } from './consult-snapshot.js';

test('parseCommercialMailto matches commercial contact emails only', () => {
  assert.deepEqual(parseCommercialMailto('mailto:hello@nocobase.com'), {
    email: 'hello@nocobase.com',
    hasSubject: false,
  });
  assert.deepEqual(parseCommercialMailto('mailto:PARTNER@nocobase.com?body=hi'), {
    email: 'partner@nocobase.com',
    hasSubject: false,
  });
  assert.deepEqual(parseCommercialMailto('mailto:hello@nocobase.com?subject=Preset'), {
    email: 'hello@nocobase.com',
    hasSubject: true,
  });
  assert.equal(parseCommercialMailto('mailto:security@nocobase.com'), null);
  assert.equal(parseCommercialMailto('https://www.nocobase.com/contact/'), null);
});

test('buildTrackedMailto injects 6-digit consult code into subject without modifying existing subject', () => {
  assert.equal(
    buildTrackedMailto('mailto:hello@nocobase.com', '482913', 'en'),
    'mailto:hello@nocobase.com?subject=NocoBase%20Inquiry%20%5B482913%5D',
  );
  assert.equal(
    buildTrackedMailto('mailto:hello@nocobase.com', '482913', 'zh'),
    `mailto:hello@nocobase.com?subject=${encodeURIComponent('NocoBase 商业咨询 [482913]')}`,
  );
  assert.equal(
    buildTrackedMailto('mailto:partner@nocobase.com', '482913', 'en'),
    'mailto:partner@nocobase.com?subject=NocoBase%20Partner%20Inquiry%20%5B482913%5D',
  );
  assert.equal(
    buildTrackedMailto('mailto:hello@nocobase.com?subject=KeepMe', '482913', 'en'),
    'mailto:hello@nocobase.com?subject=KeepMe',
  );
});

test('canSendSnapshot blocks localhost from hitting production Customer Portal but allows custom test endpoints', () => {
  assert.equal(canSendSnapshot(DEFAULT_ATTRIBUTION_ENDPOINT, 'localhost'), false);
  assert.equal(canSendSnapshot(DEFAULT_ATTRIBUTION_ENDPOINT, '127.0.0.1'), false);
  assert.equal(canSendSnapshot(DEFAULT_ATTRIBUTION_ENDPOINT, 'www.nocobase.com'), true);
  assert.equal(canSendSnapshot('http://127.0.0.1:3000/api/attribution/consult-codes', 'localhost'), true);
});

test('sendConsultSnapshot posts JSON payload with keepalive and omit credentials', () => {
  const calls = [];
  const sent = sendConsultSnapshot(
    {
      consult_code: '482913',
      channel: 'email',
      stage: 'email_clicked',
      email_to: 'hello@nocobase.com',
      attribution: { first_source: 'google' },
    },
    {
      hostname: 'www.nocobase.com',
      fetchImpl: (url, init) => {
        calls.push({ url, init });
        return Promise.resolve({ status: 204 });
      },
    },
  );
  assert.equal(sent, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, DEFAULT_ATTRIBUTION_ENDPOINT);
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.credentials, 'omit');
  assert.equal(calls[0].init.keepalive, true);
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.consult_code, '482913');
  assert.equal(body.channel, 'email');
  assert.equal(body.email_to, 'hello@nocobase.com');
});
