# 漢検4級 新出313字を読み・書き取り各2問にする増補

公開済みの `3a7a866d6418e884e74490307e7d29907ca2b342`（通常練習862問）を基点にしました。新出313字のうち、読み・書き取りが各2問以上あるのは110字でした。残る203字には、読みと書き取りがそれぞれ1問ずつ不足していました。

| 区分 | セット | 対象字 | 読み | 書き取り | 各2問以上の累計 | 残り |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | 44〜50 | 70 | 70 | 70 | 180字 | 133字 |
| B | 51〜57 | 70 | 70 | 70 | 250字 | 63字 |
| C | 58〜64 | 63 | 63 | 63 | 313字 | 0字 |

パッチはA、B、Cの順に適用します。各段階で、その段階までのセットを通常練習から選べます。全適用後は通常練習1,268問です。読み632問、書き取り628問、四字熟語8問を含みます。2問の集計では、既存の熟語全体の読みなど、その字を下線部・正答に含む出題も数えます。今回追加した406問はいずれも、読みまたは書き取りで対象字を一字に絞っています。


独立レビューで追加406問のうち40問（読み18問、書き取り22問）を修正しました。「承濁」となる書き取りは「濁流」に、「海狭」となる読みは「狭小」に替えました。「病気とたたかう」は「戦う」も成り立つため、「闘病」を問う文に変更しました。既存862問の設問データとID、模試3回分は同一です。既存の「繁る（しげる）」は常用漢字表で「繁」の読みとして示されないため別件として記録しています。

一字だけを解答する問題に限る集計では、読み・書き取りがともに各2問以上あるのは277字です。残る36字のうち各2問に届いていない形式には、熟語の一部として対象字を含む既存問題があります。

文脈数と音訓の種類を別に集計しました。今回補充した203字のうち107字は、追加した読み問題と書き取り問題が異なる代表音訓を使っています。セット11〜64の代表音訓タグで、読み・書き取りを合わせて2種類以上を確認できるのは188字です。熟字訓の読みは語単位で集計します。

## 確認手順

```text
node scripts/audit-grade4-practice-batch2.mjs --finish --gaps-only
node scripts/audit-grade4-practice-batch2.mjs --finish --per-character
node scripts/audit-grade4-practice-batch2.mjs --finish --require-complete
python scripts/check-grade4-official-allocation.py <級別漢字表PDF>
python scripts/check-grade4-practice-batch2-readings.py --finish <常用漢字表音訓索引HTML>
node --test tests/kanken4-practice-expansion.test.mjs
```

不足票は増補前のデータから再現できます。最終段階では、候補各字・形式への追加数と増補後の独立した文脈数を確かめます。近似照合は正規化した文が10字以上で編集距離22%以下を対象とし、既存の通常練習・模試3回・5〜10級で展開される設問・新規設問同士を調べます。答え字の露出、問題ID、手書きのお手本と認識ラベルも確認します。

Edgeの確認は `scripts/serve.mjs` を起動して `APP_URL` を設定し、`tests/kanken4-practice-expansion-browser.mjs`、`tests/kanken4-browser.mjs`、`tests/kanken4-mock-browser.mjs` を実行します。

- 配当は検定協会の級別漢字表を参照しています。 [級別漢字表](https://www.kanken.or.jp/kanken/outline/data/outline_degree_national_list20200217.pdf)
- 代表音訓と用例は文化庁の索引を参照しています。 [常用漢字表の音訓索引](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/)
