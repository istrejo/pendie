// Builds the web app and publishes it to https://pendie.trejodev.com.
// Usage: npm run deploy [-- --dry-run]
import { execFileSync } from 'node:child_process';

const dryRun = process.argv.includes('--dry-run');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const run = (...args) => execFileSync('npx', args, { stdio: 'inherit' });

// The version names a commit, so what is published must match that commit
if (!dryRun && git('status', '--porcelain', '--', '.', ':!ios', ':!android')) {
  console.error('There are uncommitted changes. Commit them before publishing.');
  process.exit(1);
}

const now = new Date();
const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
  .map((part) => String(part).padStart(2, '0'))
  .join('-');
const version = `${day} · ${git('rev-parse', '--short', 'HEAD')}`;

// `cf auth whoami` can exit with 0 while signed out, so read its answer
function isSignedIn() {
  try {
    const answer = execFileSync('npx', ['cf', 'auth', 'whoami'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return JSON.parse(answer).authenticated === true;
  } catch {
    return false;
  }
}

if (!dryRun && !isSignedIn()) {
  console.error('Not signed in to Cloudflare. Run: npx cf auth login');
  process.exit(1);
}

try {
  run('ng', 'build', '--define', `PENDIE_VERSION=${JSON.stringify(version)}`);
  run('cf', 'deploy', 'www', '--message', version, ...(dryRun ? ['--dry-run'] : []));
} catch {
  console.error('Publishing failed. See the error above.');
  process.exit(1);
}
console.log(`${dryRun ? 'Checked' : 'Published'} version ${version}`);
