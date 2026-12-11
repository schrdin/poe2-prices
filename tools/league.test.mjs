// node tools/league.test.mjs
import { currentLeague as c } from './league.mjs';
let ok = true;
const t = (name, list, want) => { const got = c(list); if (got !== want) ok = false; console.log(got === want ? 'OK ' : 'NG ', name, got); };
t('Standard が先頭でも、チャレンジリーグを選ぶ', [{ id: 'Standard' }, { id: 'Hardcore' }, { id: 'Forbidden Rites' }], 'Forbidden Rites');
t('常設リーグだけ（リーグの切り替え待ち）', [{ id: 'Standard' }, { id: 'Hardcore' }, { id: 'Solo Self-Found' }, { id: 'Hardcore SSF' }], null);
t('ハードコア版よりソフトコア版', [{ id: 'HC Conquerors of Wraeclast' }, { id: 'Conquerors of Wraeclast' }, { id: 'Standard' }], 'Conquerors of Wraeclast');
t('ハードコア版だけでは追わない', [{ id: 'Standard' }, { id: 'Hardcore Forbidden Rites' }], null);
t('1.0 の一覧（2026-12-11 実際）', [{ id: 'Conquerors of Wraeclast' }, { id: 'HC Conquerors of Wraeclast' }, { id: 'Standard' }, { id: 'Hardcore' }, { id: 'Early Access' }, { id: 'HC Early Access' }], 'Conquerors of Wraeclast');
t('Early Access は常設扱い', [{ id: 'Standard' }, { id: 'Early Access' }, { id: 'HC Early Access' }], null);
t('空・不正な応答', [], null); t('null', null, null); t('id が無い', [{}, { id: '' }], null);
process.exit(ok ? 0 : 1);
