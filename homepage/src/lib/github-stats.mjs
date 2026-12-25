import { formatStars } from '@nocobase/site-shared/config';

// Keep one dated snapshot for local builds and offline CI. Only render complete
// snapshots so that the date always applies to all three counts.
const snapshot = Object.freeze({ stars: 25383, forks: 3003, releases: 950, date: '2026-12-25' });
const validCount = v => /^[1-9]\d*$/.test(v) && Number.isSafeInteger(Number(v));

// Support the existing stars-only override for the site header.
export function headerStars(env = process.env) {
  return formatStars(validCount(env.GITHUB_STARS) ? env.GITHUB_STARS : snapshot.stars);
}

export function githubStats(env = process.env) {
  const values = [env.GITHUB_STARS, env.GITHUB_FORKS, env.GITHUB_RELEASES];
  const date = env.GITHUB_STATS_DATE;
  if (!values.every(validCount) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)) return snapshot;
  const [stars, forks, releases] = values.map(Number);
  return { stars, forks, releases, date };
}

export function insertStats(html, stats = githubStats()) {
  const count = n => n.toLocaleString('en-US');
  return html.replace('{{STARS}}', count(stats.stars))
    .replace('{{FORKS}}', count(stats.forks))
    .replace('{{RELEASES}}', count(stats.releases))
    .replaceAll('{{STATS_DATE}}', stats.date);
}
