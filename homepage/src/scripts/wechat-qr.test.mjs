import assert from 'node:assert/strict';
import { test } from 'vitest';
import { getSite } from '../lib/site.mjs';
import { buildLandingSnapshotPayload, buildScanUrl, isMobileOrWechat } from './wechat-qr.js';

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

test('buildLandingSnapshotPayload preserves desktop attribution on cross-device scan without leaking phone journey', () => {
  const payload = buildLandingSnapshotPayload(
    '?c=482913&s=google&m=organic&v=v2&cv=v3&lp=%2Fzh-CN%2Fpricing%2F&ms=er,so&cid=111.222',
    {
      first_source: '(direct)',
      first_seen: '2026-12-29',
      consult_code: '',
      journey: [{ ts: 1798502400, path: '/zh-CN/wechat-connect', event: 'page_view' }],
    },
    'https://www.nocobase.com/zh-CN/wechat-connect/?c=482913',
  );

  assert.equal(payload.consult_code, '482913');
  assert.equal(payload.channel, 'wechat');
  assert.equal(payload.stage, 'qr_scanned');
  assert.equal(payload.attribution.first_source, 'google');
  assert.equal(payload.attribution.first_medium, 'organic');
  assert.equal(payload.attribution.first_version, 'v2');
  assert.equal(payload.attribution.first_landing, '/zh-CN/pricing/');
  assert.equal(payload.attribution.ga_client_id, '111.222');
  assert.deepEqual(payload.attribution.milestones, ['er', 'so', 'ws']);
  assert.equal('journey' in payload, false);
  assert.equal('journey' in payload.attribution, false);
  assert.equal('first_seen' in payload.attribution, false);
});

test('buildLandingSnapshotPayload includes full local journey on same-device mobile button click', () => {
  const journey = [
    { ts: 1798502400, path: '/zh-CN', event: 'page_view' },
    { ts: 1798502450, path: '/zh-CN/contact', event: 'page_view' },
  ];
  const payload = buildLandingSnapshotPayload(
    '?c=482913&s=baidu&m=organic&v=v3&cv=v3&dm=mobile_btn',
    {
      first_source: 'baidu',
      first_medium: 'organic',
      first_campaign: 'brand',
      first_seen: '2026-12-28',
      visited_versions: ['v3'],
      milestones: ['er'],
      consult_code: '482913',
      ga_client_id: '333.444',
    },
    'https://www.nocobase.com/zh-CN/wechat-connect/?c=482913&dm=mobile_btn',
    journey,
  );

  assert.equal(payload.device_mode, 'mobile_btn');
  assert.equal(payload.attribution.first_campaign, 'brand');
  assert.equal(payload.attribution.first_seen, '2026-12-28');
  assert.equal(payload.attribution.ga_client_id, '333.444');
  assert.deepEqual(payload.attribution.milestones, ['er', 'ws']);
  assert.deepEqual(payload.journey, journey);
});
