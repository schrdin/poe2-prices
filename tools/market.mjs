// Writes data/market.json: every poe.ninja PoE2 exchange category (currency, fragments, essences, omens, runes,
// soul cores, idols, gems, bones …) as one compact table, for the app's 相場データ tab to browse.
// Separate from prices.mjs on purpose: that one feeds the cost maths and has careful thin-market rules;
// this one is only a viewer and shows every line with its own volume, so a thin quote is visible, not hidden.
//
// Values are stored in DIVINE (the exchange's primary currency); the app converts to ex / chaos / div.
//   v = price in divine      u = units traded per day (volumePrimaryValue / primaryValue)      c = 7-day change, %
// A category that fails to download keeps its previous lines (and its old `fetched` time), so one flaky
// endpoint never empties the table.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const API = 'https://poe.ninja/poe2/api/economy';
const UA = 'poe2-prices (personal daily price sheet; +https://github.com/schrdin/poe2-prices)';
const OUT = 'data/market.json';
const sheetFile = 'data/patches/0.5.0/prices.json';

// poe.ninja `type=` -> label. Order is the order of the tabs in the app.
export const CATEGORIES = [
  ['Currency', 'Currency'], ['Fragments', 'Fragments'], ['Essences', 'Essences'], ['Ritual', 'Omens'],
  ['Runes', 'Runes'], ['SoulCores', 'Soul Cores'], ['Idols', 'Idols'], ['Abyss', 'Abyssal Bones'],
  ['Expedition', 'Expedition'], ['Delirium', 'Delirium'], ['Breach', 'Breach'], ['Verisium', 'Verisium'],
  ['UncutGems', 'Uncut Gems'], ['LineageSupportGems', 'Lineage Gems'],
];

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      const data = await res.json();
      if (process.env.ARCHIVE_DIR) {
        mkdirSync(process.env.ARCHIVE_DIR, { recursive: true });
        const name = new URL(url).searchParams.get('type') ?? 'leagues';
        writeFileSync(join(process.env.ARCHIVE_DIR, `${name}.json`), JSON.stringify(data));
      }
      return data;
    } catch (e) { last = e; await sleep(1500 * (i + 1)); }
  }
  throw last;
}

const sig = (n, d = 4) => Number(Number(n).toPrecision(d));

async function main() {
  const sheet = JSON.parse(readFileSync(sheetFile, 'utf8'));
  const league = arg('league', sheet.league);
  const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
  const sameLeague = prev && prev.league === league;
  const now = new Date().toISOString();
  console.log(`market: league ${league}`);

  const cats = {};
  let rates = null;   // units of X per 1 divine, from the Currency feed
  const failed = [];
  for (const [type, label] of CATEGORIES) {
    try {
      const feed = await getJson(`${API}/exchange/current/overview?league=${encodeURIComponent(league)}&type=${type}`);
      if (type === 'Currency') rates = { ...feed.core.rates };
      const primary = feed.core?.primary ?? 'divine';
      const names = new Map(feed.items.map((i) => [i.id, i.name]));
      // A line's price is quoted in this feed's primary currency; bring everything to divine.
      const perDiv = (p) => (p === 'divine' ? 1 : rates?.[p]);
      const k = perDiv(primary);
      if (!k) throw new Error(`cannot convert from primary "${primary}"`);
      const items = [];
      for (const l of feed.lines) {
        const name = names.get(l.id);
        if (!name || !(l.primaryValue > 0)) continue;
        items.push({
          id: l.id, name,
          v: sig(l.primaryValue / k),
          u: Math.round((l.volumePrimaryValue ?? 0) / l.primaryValue * 10) / 10,
          c: typeof l.sparkline?.totalChange === 'number' ? Math.round(l.sparkline.totalChange) : null,
        });
      }
      cats[type] = { label, fetched: now, items };
      console.log(`  ${type.padEnd(20)} ${items.length} lines`);
    } catch (e) {
      failed.push(type);
      const old = sameLeague ? prev.cats?.[type] : null;
      if (old) cats[type] = old;
      console.warn(`  WARNING ${type}: ${e.message}${old ? ' — kept previous lines' : ''}`);
    }
    await sleep(400);
  }
  if (!rates) throw new Error('no Currency feed — nothing to write');

  writeFileSync(OUT, JSON.stringify({ league, updated: now, rates, cats }) + '\n');
  console.log(`wrote ${OUT}: ${Object.keys(cats).length} categories, ${Object.values(cats).reduce((n, c) => n + c.items.length, 0)} lines${failed.length ? `, failed: ${failed.join(', ')}` : ''}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
