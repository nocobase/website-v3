import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { getSite } from './site.mjs';

// The CDN redirects these top-level addresses in every language before a request reaches the site (see notes/core-to-develop-redirects.md), so a page or redirect placed there would never be served.
const retired = /^\/(?:[a-z]{2}-[A-Z]{2}\/)?(?:core|getting-started|start|guides|faq)\//;

test('no page uses the address of a retired section', () => {
  expect(getSite().pages.map(p => p.url).filter(url => retired.test(url))).toEqual([]);
});

test('no redirect starts or ends in a retired section', () => {
  const config = readFileSync(new URL('../../astro.config.ts', import.meta.url), 'utf8');
  const addresses = [...config.matchAll(/['"`](?:\$\{lang\})?(\/[^'"`]*)['"`]/g)].map(m => m[1]);
  expect(addresses).toContain('/studio/setup/install/');
  expect(addresses.filter(address => retired.test(address))).toEqual([]);
});
