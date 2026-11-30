# poe2-prices

POE2HTC 日本語版用の、相場データ（`data/patches/0.5.0/prices.json`）を毎日更新するリポジトリです。

- 毎日 1 回、GitHub Actions が [poe.ninja](https://poe.ninja/) の PoE2 経済 API（7 リクエスト）から価格を取得します。
- 取得処理 `tools/refresh/` は [POE2HTC](https://github.com/Dboire9/POE2_HTC)（© Dboire, AGPL-3.0）のものを無改変で使っています。
  このリポジトリも同じ AGPL-3.0 です（`LICENSE`）。
- 対象リーグは poe.ninja の「いまの期間限定リーグ」（リーグ一覧の先頭）です。Standard は使いません。
- 元の運用と違い、新リーグ開始後 1 週間の保留はしません。判定結果は `status.json` に残ります。

手動で実行するとき: Actions タブ → Refresh prices → Run workflow。

## 同梱している game data について
価格の計算（エッセンス・アロイの対応づけ）のため、`data/patches/0.5.0/mods.json` と `essences.json` も置いています。
これは日本語版アプリのゲームデータと同じものです。ゲームデータを更新したとき（パッチ・新リーグ）は、ここも同じ内容に更新します。
