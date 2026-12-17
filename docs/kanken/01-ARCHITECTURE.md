# アーキテクチャ設計：モノレポ共有 ＆ 別アプリ配布（GitHub Pages）

## 1. 基本方針：「根っこは共通・入口は別」
- **既存「ひとふでヒント」**：ルートURL（`https://<user>.github.io/kanji-hint-drill/`）を維持。
- **漢検10級アプリ**：独立URL（`https://<user>.github.io/kanji-hint-drill/kanken10/`）としてそのまま配布可能にする。
- **将来の9〜5級アプリ**：同様に `kanken9/` 〜 `kanken5/` をフォルダ追加するだけで展開できる構造にする。
- ビルドツール（Webpack/Vite等）は導入せず、既存のネイティブ ES Modules（`.mjs`）＋静的ファイル構成を踏襲する（`node scripts/serve.mjs` および GitHub Pages でそのまま動作）。

## 2. ディレクトリ構成案

```text
kanji-hint-drill/
├── index.html                      # 【既存維持】ひとふでヒント入口
├── app.mjs                         # 【既存維持】ひとふでヒント本体
├── core.mjs                        # 【既存維持】記録・ストローク解析・スコープ選択
├── reading.mjs                     # 【既存維持】読み入力・正規化
├── sentences.mjs                   # 【既存維持】例文パーサ
├── shape-rules.mjs                 # 【既存維持】字形設定・評価ファサード
├── practice-sound.mjs              # 【既存維持】効果音
├── shape/                          # 【既存維持】component-engine-5 一式
├── assets/                         # 【共有】DaKanji ONNX, ORT WASM, labels.json, KleeOne
├── data/                           # 【共有】curriculum.json, kana.json, shape-components.json, shape-rules.json
│
├── shared/                         # 【新規】ひとふで・漢検で共有する低レベル基盤
│   ├── recognizer.mjs              # DaKanji ONNX 推論ラッパー（漢字・ひらがな・homographs対応）
│   ├── kanjivg-view.mjs            # KanjiVG SVG描画（1画太字・筆順番号・お手本アニメ・部首強調）
│   ├── writing-judge.mjs           # ONNX認識 + analyzeStrokes + checkCharacterShape の統合判定器
│   └── weak-stats.mjs              # アプリ横断の苦手漢字統計（任意連携）
│
├── kanken/                         # 【新規】漢検10〜5級 共通コア
│   ├── shared/
│   │   ├── kanken-runner.mjs       # テスト進行（分野別練習 / 模擬テスト / タイマー / 採点）
│   │   ├── kanken-storage.mjs      # 級別履歴の保存・復元・JSONエクスポート
│   │   ├── kanken-ui.css           # 共通レイアウト（child-ui.css / KleeOne を継承）
│   │   ├── unit-filter.mjs         # curriculum.json の東京書籍単元フィルター連携
│   │   └── modules/                # 10〜5級共通の6つの出題UIモジュール
│   │       ├── stroke-order.mjs    # [1] 筆順（太線は何画目？）・総画数（KanjiVG）
│   │       ├── reading-choice.mjs  # [2] 読み・音訓ペア・仮名遣い2択・1字穴埋め
│   │       ├── handwriting.mjs     # [3] 手書き書き取り（1〜2マス対応・○/△/×・お手本重ね）
│   │       ├── choice-generic.mjs  # [4] 汎用選択（対義語・なかま分け・熟語構成・部首名）
│   │       ├── radical-view.mjs    # [5] 部首・組み立て（9〜5級用プレースホルダ/拡張口）
│   │       └── error-correct.mjs   # [6] 誤字訂正タップ＋手書き（5級用プレースホルダ/拡張口）
│
├── kanken10/                       # 【新規・第1弾】漢検10級 配布用エントリ
│   ├── index.html                  # 10級専用HTML（`../assets/`, `../data/`, `../kanken/` を参照）
│   ├── main.mjs                    # 10級設定（grade: 1, maxScore: 150, timeMin: 40）でランナー起動
│   └── data/
│       └── kanken10-questions.json # 10級オリジナル問題バンク（全7大問）
│
└── docs/kanken/                    # 本仕様書群
```

## 3. 相対パス・アセット参照ルール（GitHub Pages 対策）
- GitHub Pages はサブパス（`/kanji-hint-drill/`）配下に公開されるため、**ルート絶対パス（`/assets/...`）は禁止**する。
- すべてモジュール基準（`new URL('../assets/recognizer.onnx', import.meta.url)`）またはエントリHTML基準の相対パス（`../assets/`, `../data/`）で解決すること。
- ONNX Runtime Web の `ort.env.wasm.wasmPaths` も `new URL('../assets/', import.meta.url).href` で動的に指定する。

## 4. `localStorage` キー設計
- 既存ひとふでヒント：`kanji-hint-drill-v1` / `kanji-hint-drill-v1-settings`（変更禁止）
- 漢検アプリ（級別分離）：
  - `kanken-drill-v1-grade10`（模擬テスト履歴・分野別正答率・設定）
  - `kanken-drill-v1-grade9` 〜 `grade5`（将来追加分）
- 共通苦手データ（オプション連携）：
  - `kanji-suite-weak-v1`：`{ [char]: { wrongCount, lastWrongAt, source } }` を軽量に記録し、漢検で間違えた漢字の復習抽出や「ひとふでヒント」への受け渡しに使えるようにする。
