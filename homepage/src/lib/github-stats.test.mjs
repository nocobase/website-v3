import { test, expect } from 'vitest';
import { githubStats, headerStars, insertStats } from './github-stats.mjs';

const env = {
  GITHUB_STARS: '31234', GITHUB_FORKS: '4321', GITHUB_RELEASES: '987',
  GITHUB_STATS_DATE: '2026-12-19',
};

test('GitHub counts and their date are rendered together', () => {
  expect(headerStars(env)).toBe('31.2K');
  const html = '{{STARS}} {{FORKS}} {{RELEASES}} <time datetime="{{STATS_DATE}}">{{STATS_DATE}}</time>';
  expect(insertStats(html, githubStats(env))).toBe('31,234 4,321 987 <time datetime="2026-12-19">2026-12-19</time>');
});

test('an incomplete response never puts a fresh date on old counts', () => {
  for (const key of Object.keys(env)) {
    expect(githubStats({ ...env, [key]: 'invalid' })).toEqual(githubStats({}));
  }
  expect(githubStats({ GITHUB_STARS: '54321' })).toEqual(githubStats({}));
});
