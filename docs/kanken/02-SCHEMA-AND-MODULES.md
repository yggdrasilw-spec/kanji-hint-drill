# 共通データスキーマ ＆ 6つの出題モジュール仕様（漢検10〜5級対応）

## 1. 級定義マニフェスト（`gradeConfig`）
各級の `main.mjs`（または `data/kanken{N}-questions.json` ルート）は共通フォーマットに従う。

```json
{
  "version": 1,
  "kankenGrade": 10,
  "schoolGrade": 1,
  "title": "かんけん 10きゅう たいさく",
  "maxScore": 150,
  "passScore": 120,
  "timeLimitMinutes": 40,
  "sections": [
    {
      "sectionNo": 1,
      "id": "sec1-reading",
      "title": "かん字の よみ",
      "instruction": "せんの かん字の よみがなを えらびましょう。",
      "module": "reading-choice",
      "pointsPerQuestion": 2,
      "mockCount": 20
    }
  ]
}
```
※ 10〜8級は `maxScore: 150, timeLimitMinutes: 40`、7〜5級は `maxScore: 200, timeLimitMinutes: 60` をそのまま設定値だけで切り替え可能とする。

## 2. 問題アイテム共通スキーマ
すべての問題は共通のメタデータ（`id`, `sectionId`, `targetChars`, `grade`, `type`）を持つ。
`targetChars`（配列）を必須にすることで、`data/curriculum.json` の東京書籍単元データと照合し**「ここまで習った単元の問題だけ出す」**フィルタリングを全大問で統一処理できる。

### 2-1. `stroke-order`（大問2：筆順・総画数）
- **自動生成＋重点リスト方式**：`data/curriculum.json` の `glyphs[char].paths` からリアルタイム生成可能。
- JSON側では「重点出題リスト（間違えやすい漢字と画番号）」または自動生成ルールを定義する。
```json
{
  "id": "k10-s2-火-1",
  "sectionId": "sec2-stroke",
  "type": "stroke-order",
  "subtype": "which-stroke",
  "char": "火",
  "targetChars": ["火"],
  "highlightStroke": 1,
  "answer": 1,
  "totalStrokes": 4
}
```
- `subtype`: `"which-stroke"`（太い線は何画目？） / `"total-strokes"`（ぜんぶで何画？ ※練習モード用オプション）
- **描画仕様（`shared/kanjivg-view.mjs`）**：
  - `viewBox="0 0 109 109"`
  - 通常画：`stroke="#222"`, `stroke-width="3.2"`
  - 対象画（`highlightStroke`）：本番準拠モードでは `stroke="#111"`, `stroke-width="8.5"`（分かりやすいモード切替時は `stroke="#d93025"`, `stroke-width="8.0"`）。
  - 正解・解説表示時：1画目から順番にアニメーション描画＋画数番号バッジ表示。
- **回答UI**：1〜12（高学年は最大20）の大きな数字ボタンをタップ。

### 2-2. `reading-choice`（大問1・3・4・5：読み・音訓ペア・仮名遣い・1字穴埋め）
`subtype` により4パターンのUIを出し分ける。

1. **`sentence-reading`（大問1：文中の漢字の読み）**
   ```json
   {
     "id": "k10-s1-001",
     "sectionId": "sec1-reading",
     "type": "reading-choice",
     "subtype": "sentence-reading",
     "targetChars": ["川"],
     "before": "きのう、",
     "target": "川",
     "after": "で さかなを みました。",
     "answer": "かわ",
     "choices": ["かわ", "やま", "いけ", "うみ"]
   }
   ```
   - 初期モードは**4択選択**（1年生がテンポよく解ける）。設定切替で `reading.mjs` のキーボード／ひらがな手書き入力にも対応可能とする。

2. **`same-kanji-pair`（大問3：同じ漢字の違う読み・2問ペア）**
   ```json
   {
     "id": "k10-s3-pair-水",
     "sectionId": "sec3-onkun",
     "type": "reading-choice",
     "subtype": "same-kanji-pair",
     "targetChars": ["水"],
     "pair": [
       { "before": "わたしは ", "target": "水", "after": "えいが すきです。", "answer": "すい", "choices": ["すい", "みず", "みな", "つゆ"] },
       { "before": "おはなに ", "target": "水", "after": "やりを します。", "answer": "みず", "choices": ["みず", "すい", "うみ", "いけ"] }
     ]
   }
   ```
   - 画面上に2つの文を並べて同時表示し、同じ漢字の音読み・訓読みの違いを意識させる。配点はペア各2点（計4点）。

3. **`kana-spelling-2choice`（大問4：正しい仮名遣い2択）**
   ```json
   {
     "id": "k10-s4-001",
     "sectionId": "sec4-kana",
     "type": "reading-choice",
     "subtype": "kana-spelling-2choice",
     "targetChars": ["王"],
     "word": "王さま",
     "answer": "おうさま",
     "choices": ["おうさま", "おおさま"],
     "explanation": "「おう」と よむ ことばは「う」を かくよ。"
   }
   ```

4. **`one-kana-fill`（大問5：読みの1文字穴埋め）**
   ```json
   {
     "id": "k10-s5-001",
     "sectionId": "sec5-fill",
     "type": "reading-choice",
     "subtype": "one-kana-fill",
     "targetChars": ["本"],
     "word": "一本",
     "readingBefore": "いっ",
     "readingAfter": "ん",
     "answer": "ぽ",
     "choices": ["ぽ", "ぼ", "ほ", "も"],
     "explanation": "「いっぽん」は まる（゜）が つくよ。"
   }
   ```
   - 初期モードは紛らわしいひっかけ4択（濁音・半濁音・長音・拗音）。オプションで「ひらがな1文字手書き（DaKanji kana）」も選択可能。

### 2-3. `handwriting`（大問6・7：漢字の書き取り・1〜2マス対応）
```json
{
  "id": "k10-s7-001",
  "sectionId": "sec7-sentence-write",
  "type": "handwriting",
  "subtype": "sentence-write",
  "targetChars": ["雨"],
  "before": "そらから ",
  "reading": "あめ",
  "after": "が ふって きました。",
  "answer": "雨",
  "boxes": 1,
  "hintsNote": "なかの てんは 4つ あるよ。"
}
```
- `boxes`: 10級は常に `1`。9〜5級の熟語書き取りでは `2`（以上）に拡張し、マスごとに独立した `strokes[]` と認識結果を持つ設計にする。
- 大問6（単語・対義語・なかま分け書き取り）は `subtype: "word-write"` または `"pair-write"`（例：「きん …… ぎん」や「あさ日」の視覚表現）をサポートする。

## 3. 手書き判定の「崩れた字」対策（`shared/writing-judge.mjs`）
既存の DaKanji ONNX + `analyzeStrokes` + `shape/engine.mjs`（`component-engine-5`）を組み合わせ、**3段階判定（○・△・×）**と**モード別ポリシー**を実装する。

### 判定ロジック（1文字あたり）
1. **DaKanji ONNX 推論**：上位候補と確率を取得（`homographs` のカタカナ→漢字変換を適用）。
2. **画数・基本構造チェック（`analyzeStrokes` + `checkCharacterShape` の `identity` 層）**：
   - 画数不一致、明確な線の過不足（`strokePresence` / `internalBars`）、字を区別する長短違反（`lengthIdentity` / `identityExtent`）を検出。
3. **3段階ステータス決定**：
   - **○（ばっちり / 正解）**：ONNX 1位が正解 ＆ 画数一致 ＆ `identity` 層が `pass`
   - **△（おしい・もうすこし）**：ONNX 上位3位以内に正解があるが、画数/書き順/向き/位置に課題あり、または `identity` が `uncertain`、あるいは `writing`/`beauty` に重要指摘あり
   - **×（ちがうよ / 不正解）**：ONNX 候補外、または `identity` 層が明確に `fail`（例：犬の点がない、本の横棒がない等）

### モード別の扱い（重要）
| モード | ○ の扱い | △ の扱い | × の扱い | お手本重ね合わせ |
| :--- | :--- | :--- | :--- | :--- |
| **分野別トレーニング** | 正解（美文字ヒントがあれば任意表示） | **書き直し推奨**（赤表示＋KanjiVGお手本を薄く重ねて「どこを直せば○になるか」を表示） | 不正解＋お手本アニメ | その場で即表示 |
| **模擬テスト（40分）** | テスト中は無判定で次へ進み、終了時に一括採点 | **採点ルール**：字形が成立（ONNX上位かつ `identity` が `fail` でない）なら**「仮正解（ちゅうい付き）」**として得点加算し、結果画面で書いた筆跡とお手本を並べて表示（本人・保護者・先生が○/×を確定調整できる自己確認トグル付き） | 不正解（0点） | テスト終了後のふりかえり一覧で全問確認 |

※ 模擬テスト中に毎回美文字指摘で止まらないため、本番と同じ40分のテンポを保ちつつ「崩れた字を放置しない」設計を両立できる。
