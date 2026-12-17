# Codex 実装指示書：漢検10〜5級対策アプリ基盤 ＆ 漢検10級アプリ構築

## 目的
既存の `kanji-hint-drill`（「ひとふでヒント」）リポジトリの資産を**非破壊で共有**し、GitHub Pages で別アプリ（別URL）として配布できる **漢検対策アプリスイート（10〜5級対応アーキテクチャ）** と、第1弾となる **漢検10級対策アプリ（`kanken10/`）** を実装する。

## 最重要制約（厳守）
1. **既存アプリ（ルート直下の `index.html`, `app.mjs`, `shape-review.html` 等）の動作・URL・保存データ（`STORAGE_KEY = 'kanji-hint-drill-v1'`）を絶対に壊さないこと。**
2. 既存テスト（`node --test tests/*.test.mjs` および既存の `.cjs` ブラウザテスト）がすべて引き続きパスすること。
3. 外部APIや有料サービスを追加しないこと。推論・データはすべてリポジトリ内の静的ファイル（`assets/`, `data/`）から相対パスで読み込むこと。
4. 過去問PDFや教科書の文章をそのまま複製せず、出題形式・傾向・難易度のみを再現した**完全オリジナルの問題データ**を作成すること。
5. ライセンス表記（KanjiVG CC BY-SA 3.0 / JMdict・KANJIDIC2 CC BY-SA 4.0 / DaKanji MIT / ONNX Runtime Web MIT / Klee One OFL）を新アプリのフッターまたはクレジット画面にも明記すること。

## 参照すべき設計書
- `docs/kanken/01-ARCHITECTURE.md`：ディレクトリ構成・既存モジュール共有方針・GitHub Pages 相対パス設計
- `docs/kanken/02-SCHEMA-AND-MODULES.md`：10〜5級共通の問題JSONスキーマ・6つの共通問題モジュール・採点エンジン接続仕様
- `docs/kanken/03-KANKEN-10-SPEC.md`：漢検10級 全7大問（81問・150点・40分）の詳細仕様と判定ポリシー
- `docs/kanken/04-ROADMAP-9-TO-5-AND-QA.md`：9〜5級への拡張ルール・テスト計画・品質チェックリスト

## 推奨実装ステップ（1ステップごとにテスト通過を確認）
1. **Step 1（共有レイヤーの切り出し・非破壊）**
   - `app.mjs` 内に閉じている ONNX 推論初期化・128x128 描画推論・`homographs` 正規化・KanjiVG SVG 描画・`referenceStrokes` 変換を、再利用可能な ES Module として `shared/recognizer.mjs`・`shared/kanjivg-view.mjs`・`shared/writing-judge.mjs` に抽出する（既存の `app.mjs` は段階的に参照するか、安全のため既存動作を壊さないラッパーとする）。
2. **Step 2（漢検共通ランナー＆問題モジュール実装）**
   - `kanken/shared/` に共通テストランナー（分野別練習モード／模擬テストモード／タイマー／150・200点採点／結果ふりかえり／`localStorage` 履歴・苦手連携）と、10級で必要な4モジュール（筆順・選択・1文字穴埋め・書き取り）を実装する。
3. **Step 3（漢検10級データ＆専用入口 `kanken10/` 実装）**
   - `kanken10/index.html`、`kanken10/data/kanken10-questions.json`（オリジナル問題バンク：小1配当80字を網羅し、全7大問の模擬テストを複数パターン生成可能）を実装する。
   - 「東京書籍の単元でしぼる」オプションを `data/curriculum.json` から自動連携する。
4. **Step 4（検証・自動テスト追加）**
   - `tests/kanken10.test.mjs`（データ整合性・小1漢字80字外の未習漢字混入チェック・配点合計150点検証・筆順画数と `curriculum.json` の一致検証）と `tests/kanken10.cjs`（Playwright による全7大問通し動作・Chromebook横長＆タブレット表示確認）を追加し、全テストを実行・修正する。
