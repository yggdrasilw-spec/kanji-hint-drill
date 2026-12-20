# 漢検4級 通常練習の第3次増補

第1次の独立レビュー済みコミット `aea00b3` と、第2次の独立レビュー済みコミット `d9570c5` のデータを基点にしました。第2次までに通常練習348問があり、4級新出313字のうち読み・書き取りの両方で未出題だった142字から60字を選びました。セット18〜23は各10字の読み・書き取りを1問ずつ、セット24はうち10字の別問題を1問ずつ収録しています。通常練習は計488問です。

## 集計

| 対象 | 分野 | 増補前 0 / 1 / 2以上 | 増補後 0 / 1 / 2以上 |
| --- | --- | ---: | ---: |
| 4級新出313字 | 読みの文脈 | 169 / 124 / 20 | 109 / 174 / 30 |
| 4級新出313字 | 書き取りの文脈 | 165 / 128 / 20 | 105 / 178 / 30 |
| 累計1,339字 | 読みの文脈 | 1,172 / 147 / 20 | 1,112 / 197 / 30 |
| 累計1,339字 | 書き取りの文脈 | 1,167 / 152 / 20 | 1,107 / 202 / 30 |

新出字で両形式とも未出題は142→82字。両形式を1問以上出せるのは121→181字、両形式を2問以上出せるのは20→30字です。通常練習と模試3回の360採点欄は別に集計しています。新たに通常練習へ追加した60字のうち22字は、すでに模試の読み・書きの対象になっていました。今回作った設問は、模試を含む既存の設問と文面の正規化一致・近似を照合しました。

「傾く」と「傾斜」のように、入力に使うかなと常用漢字表にある完全な音訓を別々に記録しました。第3次の60字のうち、代表的な音訓が2つ以上出る字は、読み問題で10字、書き取りで9字、両形式を通して38字です。たとえば「ぶどう狩り」の「が」は「かり」と数えます。字別JSONには分野ごとの独立した文脈数と、音訓別の設問数を出力します。音訓別集計の照合範囲はセット11〜24です。「梅雨」「土産」「太刀」の読みは引き続き語単位で集計しています。

## 再現

```text
python scripts/check-grade4-official-allocation.py <級別漢字表PDF>
python scripts/check-grade4-practice-batch2-readings.py --batch3 <文化庁の音訓索引を保存したHTML>
node scripts/audit-grade4-practice-batch2.mjs --batch3 --per-character
node --test tests/kanken4-practice-expansion.test.mjs
```

照合対象は、4級の既存練習、模試3回、5〜10級の実行時に展開される設問、および第3次の追加設問同士です。正規化後の文が10字以上の場合に、編集距離22%以下を近似として調べます。追加設問の対象字・安定ID・問題文への答えの露出、書き取り欄と筆順パス、DaKanjiラベルも検証します。Edgeでの回帰確認はランチャー `scripts/serve.mjs` と `APP_URL` を使い、`tests/kanken4-practice-expansion-browser.mjs`、`tests/kanken4-browser.mjs`、`tests/kanken4-mock-browser.mjs` を実行します。

- 配当は日本漢字能力検定協会の級別漢字表に基づきます。 [級別漢字表](https://www.kanken.or.jp/kanken/outline/data/outline_degree_national_list20200217.pdf)
- 代表音訓は文化庁の常用漢字表に基づきます。漢検の採点基準は協会の資料を参照します。 [音訓索引](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/) [漢検の採点基準](https://www.kanken.or.jp/kanken/saiten/)
- 追加の筆順見本はKanjiVG © Ulrich Apelの標準SVGから対象60字のパスを抽出したデータです。 [KanjiVG](https://kanjivg.tagaini.net/) [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
