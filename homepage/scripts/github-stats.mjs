// Public GitHub requests only. CI appends validated numeric values to GITHUB_ENV.
import { GITHUB_REPO } from '@nocobase/site-shared/config';

async function github(path = '') {
  const response = await fetch('https://api.github.com/repos/' + GITHUB_REPO + path, {
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response;
}

try {
  const [repo, releases] = await Promise.all([github(), github('/releases?per_page=1')]);
  const { stargazers_count: stars, forks_count: forks } = await repo.json();
  // One public release per page, including prereleases. Drafts require authentication.
  const link = releases.headers.get('link');
  const last = link?.match(/[?&]page=(\d+)>;\s*rel="last"/i);
  const count = last ? Number(last[1]) : null;
  if (![stars, forks, count].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new Error('Incomplete GitHub statistics');
  }
  console.log('GITHUB_STARS=' + stars);
  console.log('GITHUB_FORKS=' + forks);
  console.log('GITHUB_RELEASES=' + count);
  console.log('GITHUB_STATS_DATE=' + new Date().toISOString().slice(0, 10));
} catch (error) {
  console.warn('::warning::Using the dated GitHub snapshot. ' + error.message);
}
