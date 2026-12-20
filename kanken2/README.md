# 漢検2級

練習は `/kanken2/`、模試は `/kanken2/mock/`。準2級の練習画面に2級へのリンクがあります。2級の学習記録はブラウザーの `kanken-drill-v1-gradegrade2` に保存します。

## 参照形式

2026年度第1回Aと第2回E・Fは9大問、120採点単位、200点。60分で、80％程度（160点）を合格の目安とします。

| 大問 | 方式 | 採点単位 | 点 |
| --- | --- | ---: | ---: |
| 1 | 読みをひらがなで入力 | 30 | 30 |
| 2 | 音訓の組5組。音と訓を別々に入力し、各1点 | 10 | 10 |
| 3 | 熟語の構成を5分類から選択 | 10 | 20 |
| 4 | 四字熟語の二字補充10問と、同じ候補からの意味選択5問 | 15 | 30 |
| 5 | 対義語5問と類義語5問。読みの一覧から選び、漢字二字を書く | 10 | 20 |
| 6 | 同音・同訓異字5組。最初の4組は各問二字、最後の1組は各問一字 | 10 | 20 |
| 7 | 誤字と正字を両方書く | 5 | 10 |
| 8 | 漢字一字と送り仮名を両方入力 | 5 | 10 |
| 9 | 文中の読みを漢字にする | 25 | 50 |

四字熟語の補充は二字がそろって2点。意味は補充とは独立に2点。誤字訂正と送り仮名も各欄をそろえて2点になります。手書きが曖昧な場合は共通の要確認扱いとし、弱点の誤答回数には直ちに加算しません。

2024年度第3回Gの第2大問は部首10問でした。2級の通常練習には部首を収録しています。模試3回は2026年度A・E・Fの構成を採用しました。問題本文・選択肢・設問の組み合わせは独自作問です。

- [各級の概要と対象文字数](https://www.kanken.or.jp/kanken/grades/overview/) ・ [公式問題例の案内](https://www.kanken.or.jp/kanken/grades/sample/)
- [2026年度第1回A 問題](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_2m_3.pdf) ・ [標準解答](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_2k_3.pdf)
- [2026年度第2回E 標準解答](https://www.kanken.or.jp/kanken/result/data/kanken_hyoujun_kaitou20261023.pdf#page=1) ・ [F 標準解答](https://www.kanken.or.jp/kanken/result/data/kanken_hyoujun_kaitou20261024.pdf#page=1)
- [2024年度第3回G 標準解答](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_2k.pdf)
- [級別漢字表](https://www.kanken.or.jp/kanken/outline/data/outline_degree_national_list20200217.pdf) ・ [常用漢字表の音訓索引](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/)

## 作問と確認

- `practice-first-*.mjs` に新出185字の第1文脈、`practice-second-*.mjs` に第2文脈以降、`practice-formats.mjs` に形式別練習を収めます。字・読み・書き・各セットのIDは生成時に固定します。監査の `coverage` が字ごとの作問台帳です。`弥生` は語の読みとして記録します。
- 模試では `paper-1.mjs` が設問、`papers.mjs` が登録です。二字補充で見せる文字と読み候補を点検し、10問のうち5問に意味設問を設定します。
- 入力用の字体には級別漢字表の字を使用します。音訓照合用の字体対応は監査に限定しています。追加筆順パスは既存と同じ KanjiVG 由来で、© Ulrich Apel、CC BY-SA 3.0。既存のパスがある字は共用します。

```sh
python scripts/audit-grade2-allocation.py /path/to/allocation.pdf
node scripts/build-grade2-paths.mjs /path/to/kanjivg/kanji
node scripts/audit-grade2.mjs > grade2-coverage.json
node scripts/audit-grade2-readings.mjs /path/to/joyo-index.html
APP_URL=http://127.0.0.1:9052/ node tests/kanken2-browser.mjs
```

配当監査には PyMuPDF が必要です。ブラウザーテストは Playwright または `PLAYWRIGHT_MODULE` で指定した同等のモジュールを使います。練習は798採点単位です。新出185字すべてを読みと書き取りの各2文脈以上で扱い、46字で異なる常用音訓も収録しています。四字熟語は2級内および準2級・3〜10級と語単位で照合します。

読み練習の「憧憬」には慣用読みも許容しています。読みの両形は [デジタル大辞泉の憧](https://kotobank.jp/word/%E6%86%A7-530435) を参照しました。
「錦上添花」の語義は [イミダスの四字熟語辞典](https://imidas.jp/fourchars/detail/X-01-S-07-A-0014.html) も参照しました。

初版レビューを反映し、「顎骨」「青嵐」「下顎」には別読みを追加。「乞う」「臆断」は書き取りの文脈で答えを絞れるよう修正しました。初版の「試行錯誤」など、下級で同じ語を問う四字熟語は差し替えました。

[顎骨 JMdict](https://www.edrdg.org/jmdemo/entr.py?g=1577510.1~1945526&svc=jmdemo) ・ [青嵐 漢字ペディア](https://www.kanjipedia.jp/kotoba/0003866500) ・ [下顎 大辞泉](https://kotobank.jp/word/%E4%B8%8B%E9%A1%8E-459231) ・ [請う・乞う 漢字ペディア](https://www.kanjipedia.jp/sakuin/doukunigi/items/0002339200)
