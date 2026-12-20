# 漢検3級 通常練習の網羅追加レビュー

基点は `6cb3811`、作者差分は `3f47a81` です。既存334問の生成済みデータと問題ID、模試第1・2回が一致することを別チェックアウトと比較しました。通常練習のセット10〜21に読み179問、書き取り181問を加え、全21セット・694問です。

| 新出284字のうち1問以上出る字 | 追加前 | 追加後 |
| --- | ---: | ---: |
| 読み | 105 | 284 |
| 書き取り | 103 | 284 |
| 両方 | 99 | 284 |

出題範囲や正答に字が入っている場合を数えます。たとえば「足袋」は読みを語単位で扱い、「袋」の単独の読みとしては数えません。

## 独立レビュー

48問の出題語・文脈・音訓タグを修正しました。さらに「甲板」は文化庁の常用漢字表に従って「かんぱん」「こうはん」の両方を正答にしました。同音の主要候補が出た29問は文意を確認しました。「絞る」はカメラの「絞り」に替え、「華やか」は「花やか」が成り立つため「豪華」に差し替えました。 [常用漢字表の音訓索引](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/)

既存練習と、独立レビュー済み第3回 `a685c6b` までの模試を照合しました。置換していない模試との出題語一致は「排斥」「徐行」「福祉」「陪審」の4語です。文脈と答え方が異なり、同文・近似文は0件です。第3回模試のデータはこの差分に含みません。

追加の手書き参照は170字です。 `node scripts/build-grade3-practice-coverage-paths.mjs <KanjiVGのSVGディレクトリ>` で再生成できます。 [KanjiVG](https://kanjivg.tagaini.net/) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

## 再現

- `node scripts/audit-grade3-practice-coverage.mjs --baseline` と `node scripts/audit-grade3-practice-coverage.mjs` で基点と増補後の字別分布を出力できます。
- `node --test tests/kanken3-practice-coverage.test.mjs`。基点の `kanken3` は `GRADE3_PRACTICE_REFERENCE_DIR`、文化庁の音訓索引HTMLは `GRADE3_JOYO_HTML` で指定できます。
- ローカルサーバーのURLを `APP_URL` に設定し、`node tests/kanken3-practice-coverage-browser.mjs` で新セットの件数、採点、履歴の再表示、弱点復習、手書き採点を確認できます。
