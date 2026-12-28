import assert from 'node:assert/strict';
import { test } from 'vitest';
import { getSite } from '../lib/site.mjs';
import { buildScanUrl, isMobileOrWechat } from './wechat-qr.js';

test('buildScanUrl targets the actual zh-CN wechat-connect route with attribution params', () => {
  const page = getSite().byId.get('wechat-connect');
  assert.ok(page, 'wechat-connect page should exist in site');

  const url = new URL(
    buildScanUrl('482913', {
      first_source: 'google',
      first_medium: 'organic',
      first_version: 'v3',
      first_landing: '/zh-CN/pricing/',
      milestones: ['ct', 'vc'],
      ga_client_id: '123.456',
    }),
  );

  assert.equal(url.origin, 'https://www.nocobase.com');
  assert.equal(url.pathname, page.path('zh'));
  assert.equal(url.pathname, '/zh-CN/wechat-connect/');
  assert.equal(url.searchParams.get('c'), '482913');
  assert.equal(url.searchParams.get('s'), 'google');
  assert.equal(url.searchParams.get('m'), 'organic');
  assert.equal(url.searchParams.get('v'), 'v3');
  assert.equal(url.searchParams.get('cv'), 'v3');
  assert.equal(url.searchParams.get('lp'), '/zh-CN/pricing/');
  assert.equal(url.searchParams.get('ms'), 'ct,vc');
  assert.equal(url.searchParams.get('cid'), '123.456');
});

test('isMobileOrWechat detects mobile/WeChat UAs without misclassifying desktop browsers', () => {
  assert.equal(
    isMobileOrWechat('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'),
    false,
  );
  assert.equal(
    isMobileOrWechat('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Edg/131.0.0.0'),
    false,
  );
  assert.equal(
    isMobileOrWechat('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'),
    true,
  );
  assert.equal(
    isMobileOrWechat('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile Safari/537.36 MicroMessenger/8.0.50'),
    true,
  );
});
