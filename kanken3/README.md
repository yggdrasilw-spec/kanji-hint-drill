# 漢検3級 初回版レビュー

初版は公開版 `3a7a866` を基点としました。独立レビュー済みの差分は4級更新後の公開版 `4d09efb` に適用できます。練習は `/kanken3/`、模試は `/kanken3/mock/` から開きます。それぞれのページから行き来できます。

## 教材

- 通常練習は読み80問、書き取り80問、四字熟語8問です。読みと書き取りは各16問の5セット、四字熟語は各4問の2セットです。音訓の使い分けがある字は両方を取り入れ、語形・熟語・文脈を変えています。
- 読み書きの主対象は3級新出35字と下位級4字です。全39字に読み・書きそれぞれ2文脈以上があり、新出字のうち30字に異なる読みを用意しました。出題語に添えた別の漢字や四字熟語の出題字は、読み書き両方を練習できる字数に含めていません。
- 模試は6月21日実施の2026年度第1回Aと同じ10大問、120小問、60分、200点です。アプリの合格目安を140点としています。設問文、組み合わせ、選択肢は独自作成です。
- 保存は `kanken-drill-v1-grade3` を使います。「ホームへ」で模試を中断すると残り時間を保存します。ページを閉じた場合は期限が経過します。結果では判定が難しい字を手書きと手本で比較できます。

| 大問 | 小問数 | 1問の点数 |
| --- | ---: | ---: |
| 読み | 30 | 1 |
| 同音・同訓異字 | 15（3問×5組） | 2 |
| 漢字識別 | 5 | 2 |
| 熟語の構成 | 10 | 2 |
| 部首 | 10 | 1 |
| 対義語・類義語 | 10 | 2 |
| 漢字と送り仮名 | 5 | 2 |
| 四字熟語 | 10 | 2 |
| 誤字訂正 | 5 | 2 |
| 書き取り | 20 | 2 |

読みと送り仮名はひらがなで解答します。漢字と送り仮名、四字熟語の二字、誤字と正字、複数字の書き取りは、いずれも一小問の全欄が正解なら2点です。片方だけの正解には点を付けません。判読が確定しない手書きは「要確認」とし、確認後に得点へ反映できます。

## 参照資料

- 3級の対象は1,623字。4級までの1,339字に、新配当対応版の3級欄にある284字を加えています。 [級別概要](https://www.kanken.or.jp/kanken/grades/overview/) [級別漢字表（PDF）](https://www.kanken.or.jp/kanken/outline/data/outline_degree_national_list20200217.pdf#page=10)
- 2026年度第1回Aの問題冊子と標準解答を照合して、部首1点、二字補充、誤字・正字の記入欄、漢字識別の共通候補、対義語と類義語の共通読み候補を確認しました。 [問題冊子（PDF）](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_3m_3.pdf) [標準解答（PDF）](https://www.kanken.or.jp/kanken/grades/sample/data/outline_degree_example_3k_3.pdf) [協会の配点資料（PDF）](https://www.kanken.or.jp/dan-sprt/kanken/tool/data/sup_k_h_c_10_1.pdf#page=4)
- 手書きは字体を見分ける協会の方針を参照し、認識と字形を照合して判定します。 [漢検の採点について](https://www.kanken.or.jp/kanken/saiten/) [3級の検定時間](https://www.kanken.or.jp/kanken/grades/meyasucheck/grade-3/)

## 再現と確認

- 内容・採点の検証は `node --test tests/kanken3.test.mjs`。字別の集計は `GRADE3_COVERAGE=1 node tests/kanken3.test.mjs`。
- ブラウザ検証はサーバーを起動して `APP_URL=http://127.0.0.1:8897/ node tests/kanken3-browser.mjs`。Playwrightのモジュールとブラウザの実行ファイルを指定する場合は `PLAYWRIGHT_MODULE` と `CHROMIUM_PATH` を使います。
- 追加の筆順データは80字分です。KanjiVG © Ulrich Apel、CC BY-SA 3.0。取得元は [KanjiVGの参照コミット](https://github.com/KanjiVG/kanjivg/tree/9b39713b8901dbd8ac7fc69d27935168e3e44553) です。生成は `node scripts/build-grade3-paths.mjs /path/to/kanjivg/kanji`。
- 配当と主対象字の読みは `python scripts/audit-grade3-official.py <級別漢字表PDF> <常用漢字表音訓索引HTML>` で再確認できます。手書き採点はブラウザーで筆順パスをなぞって検証しました。生徒の実筆跡と日本語IMEでの変換操作は今後の確認事項です。
