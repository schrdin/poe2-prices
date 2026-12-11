// Decides whether this scheduled run should fetch prices (the workflow runs every 6 hours, but a quiet
// league only needs one fetch a day). Costs one request to poe.ninja (the league list).
//   run when: started by hand · the league on poe.ninja is not the one in the sheet (a new league) ·
//             the sheet's league is still in its first week · the last fetch was 20+ hours ago (the daily one).
// The daily fetch is keyed to the age of the last fetch, not to the clock: GitHub starts scheduled runs up to
// an hour late, and a rule like "only in the 06:xx hour" would silently skip the day when a run slipped past it.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { currentLeague } from './league.mjs';

const UA = 'poe2-prices (personal daily price sheet; +https://github.com/schrdin/poe2-prices)';
const DAY = 86_400_000;
const sheet = JSON.parse(readFileSync('data/patches/0.5.0/prices.json', 'utf8'));
const age = Math.floor((Date.now() - Date.parse(sheet.leagueSince ?? '1970-01-01')) / DAY);

let top = null;
let listed = false;   // the league list was read (an empty answer from currentLeague then means "between leagues")
try {
  const res = await fetch('https://poe.ninja/poe2/api/economy/leagues', { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (res.ok) { const list = await res.json(); listed = Array.isArray(list) && list.length > 0; top = currentLeague(list); }
} catch { /* decided below */ }

// A new league is listed on poe.ninja a little before trading starts. Until its Currency feed quotes the
// Exalted Orb, prices.mjs cannot compute anything (it failed on 2026-12-11): wait and keep the old sheet.
let notTraded = false;
if (top && top !== sheet.league) {
  try {
    const res = await fetch(`https://poe.ninja/poe2/api/economy/exchange/current/overview?league=${encodeURIComponent(top)}&type=Currency`,
      { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    const cur = res.ok ? await res.json() : null;
    notTraded = !(Array.isArray(cur?.lines) && cur.lines.some((l) => l?.id === 'exalted' && Number(l.primaryValue) > 0));
  } catch { notTraded = true; }
}

const reasons = [];
if (process.env.EVENT === 'workflow_dispatch') reasons.push('manual run');
if (top && top !== sheet.league) reasons.push(`new league on poe.ninja: ${sheet.league} -> ${top}`);
if (age < 8) reasons.push(`league is ${age} day(s) old (first-week data is archived)`);
const lastRan = existsSync('status.json') ? Date.parse(JSON.parse(readFileSync('status.json', 'utf8')).ranAt ?? '') : NaN;
const sinceHours = Number.isFinite(lastRan) ? (Date.now() - lastRan) / 3_600_000 : Infinity;
if (sinceHours >= 20) reasons.push(`daily: last fetch ${Number.isFinite(sinceHours) ? Math.round(sinceHours) + ' h ago' : 'unknown'}`);

// Between two leagues only Standard & co. are listed: keep the last league's sheet as it is and wait.
const between = listed && top === null;   // a manual run too: there is no league to price
const run = reasons.length > 0 && !between && !notTraded;
console.log(`last fetch: ${Number.isFinite(sinceHours) ? sinceHours.toFixed(1) + ' h ago' : 'unknown'}`);
console.log(`sheet league: ${sheet.league} (day ${age}); poe.ninja top league: ${top ?? 'unreachable'}`);
if (between) console.log('BETWEEN LEAGUES: only Standard-type leagues are listed on poe.ninja; the sheet keeps the last league as it is');
if (notTraded) console.log(`NEW LEAGUE NOT TRADED YET: ${top} has no Exalted Orb quote on poe.ninja; the sheet keeps ${sheet.league} until it does`);
console.log(run ? `RUN: ${reasons.join('; ')}` : 'SKIP: nothing to do this time');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `run=${run}\nreason=${reasons.join('; ')}\n`);
