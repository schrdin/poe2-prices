// どのリーグの相場を記録するかを決める。poe.ninja の一覧の先頭を取ると、チャレンジリーグが終わって
// 次のリーグが始まるまでの間は Standard が先頭になり、Standard の相場を記録してしまう（2026-12-08 に実際に起きた）。
// そこで Standard / Hardcore（HC）/ SSF / Ruthless / Early Access（1.0 で旧キャラが移る常設リーグ）系を除き、残ったものの先頭を「いまのリーグ」とする。
// 残らなければ null（= リーグの切り替え待ち。何も書き換えない）。
const PERMANENT = /standard|hardcore|\bhc\b|ssf|solo self|ruthless|early access|^private/i;

/** @param {{id?: string}[] | unknown} leagues  poe.ninja /leagues の応答 */
export function currentLeague(leagues) {
  if (!Array.isArray(leagues)) return null;
  return leagues.find((l) => l && typeof l.id === 'string' && l.id.trim() && !PERMANENT.test(l.id))?.id ?? null;
}
