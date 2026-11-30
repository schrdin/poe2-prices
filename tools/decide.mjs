// Decides whether this scheduled run should fetch prices (the workflow runs every 6 hours, but a quiet
// league only needs one fetch a day). Costs one request to poe.ninja (the league list).
//   run when: started by hand · the league on poe.ninja is not the one in the sheet (a new league) ·
//             the sheet's league is still in its first week · it is the daily slot (06:xx UTC).
import { appendFileSync, readFileSync } from 'node:fs';

const UA = 'poe2-prices (personal daily price sheet; +https://github.com/schrdin/poe2-prices)';
const DAY = 86_400_000;
const sheet = JSON.parse(readFileSync('data/patches/0.5.0/prices.json', 'utf8'));
const age = Math.floor((Date.now() - Date.parse(sheet.leagueSince ?? '1970-01-01')) / DAY);

let top = null;
try {
  const res = await fetch('https://poe.ninja/poe2/api/economy/leagues', { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  top = res.ok ? (await res.json())[0]?.id ?? null : null;
} catch { /* decided below */ }

const reasons = [];
if (process.env.EVENT === 'workflow_dispatch') reasons.push('manual run');
if (top && top !== sheet.league) reasons.push(`new league on poe.ninja: ${sheet.league} -> ${top}`);
if (age < 8) reasons.push(`league is ${age} day(s) old (first-week data is archived)`);
if (new Date().getUTCHours() === 6) reasons.push('daily slot');

const run = reasons.length > 0;
console.log(`sheet league: ${sheet.league} (day ${age}); poe.ninja top league: ${top ?? 'unreachable'}`);
console.log(run ? `RUN: ${reasons.join('; ')}` : 'SKIP: nothing to do this time');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `run=${run}\nreason=${reasons.join('; ')}\n`);
