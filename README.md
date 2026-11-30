# poe2-prices

Path of Exile 2 のクラフト計算用の相場データ（`data/patches/0.5.0/prices.json`）を、毎日更新するリポジトリです。

- 毎日 1 回、GitHub Actions が [poe.ninja](https://poe.ninja/) の PoE2 経済 API（7 リクエスト）から価格を取得します。
- 出典: 取得処理 `tools/refresh/` は [Dboire9/POE2_HTC](https://github.com/Dboire9/POE2_HTC)（© Dboire, AGPL-3.0）のコードに基づきます。
  変更点は、問い合わせ時の User-Agent をこのリポジトリのものにしたことだけです。
  このリポジトリも同じ AGPL-3.0 です（`LICENSE`）。
- 対象リーグは poe.ninja の「いまの期間限定リーグ」（リーグ一覧の先頭）です。Standard は使いません。
- 元の運用と違い、新リーグ開始後 1 週間の保留はしません。判定結果は `status.json` に残ります。

手動で実行するとき: Actions タブ → Refresh prices → Run workflow。

## 同梱している game data について
価格の計算（エッセンス・アロイの対応づけ）のため、`data/patches/0.5.0/mods.json` と `essences.json` も置いています。
これは日本語版アプリのゲームデータと同じものです。ゲームデータを更新したとき（パッチ・新リーグ）は、ここも同じ内容に更新します。

## 相場一覧（data/market.json）

`tools/market.mjs` が、poe.ninja の交換所の全カテゴリ（カレンシー、フラグメント、エッセンス、お告げ、ルーン、
ソウルコア、アイドル、アビスの骨、エクスペディション、デリリウム、ブリーチ、ヴェリシウム、ジェムの原石、リネージュサポート）を
1つのファイルにまとめます（価格は div 換算、1日の取引数、7日の変化つき）。価格表と同じ実行の中で更新し、
取れなかったカテゴリは前回の行を残します。アプリの「相場データ」タブの「相場一覧」がこれを読みます。
