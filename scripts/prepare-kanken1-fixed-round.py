"""Prepare a fixed Grade 1 practice round from reviewed tab-separated rows.

Run from any directory, e.g. python -X utf8 scripts/prepare-kanken1-fixed-round.py 10 102 < reviewed.tsv
Fields: kanji, kana stem, dictionary suffix, reading sentence, writing sentence,
original explanation, alternate kana stems separated by 、, individual dictionary entry URL (or a Kanjipedia entry ID).
Use against the preceding round's coverage.tsv. Check dictionary evidence and
review the examples before preparing the round.
"""
import argparse
import json
from pathlib import Path
import re
import sys
import unicodedata


REPO = Path(__file__).resolve().parents[1]


def normalized_context(sentence):
    return "".join(unicodedata.normalize("NFKC", sentence).split())


def prepare(input_lines, prior_targets, include_first_level=False):
    rows = {}
    contexts = set()
    for line_number, line in enumerate(input_lines, 1):
        if not line.strip():
            continue
        values = line.rstrip("\r\n").split("\t")
        if len(values) != 8:
            raise ValueError(f"Row {line_number}: expected eight tab-separated fields")
        word, kana, suffix, read, write, note, variants, source = values
        encoded = word.encode("euc_jp")
        row = encoded[0] - 0xA0 if len(encoded) == 2 else 0
        first_row = 16 if include_first_level else 48
        if len(word) != 1 or len(encoded) != 2 or not first_row <= row <= 84:
            raise ValueError(f"Row {line_number}: {word} is outside the selected JIS levels")
        level = 1 if row < 48 else 2
        if word in prior_targets or word in rows:
            raise ValueError(f"Row {line_number}: {word} already has direct practice")
        if not re.fullmatch(r"[ぁ-ゖー]+", kana) or not re.fullmatch(r"[ぁ-ゖ]*", suffix):
            raise ValueError(f"Row {line_number}: invalid kana")
        aliases = variants.split("、") if variants else []
        if any(not re.fullmatch(r"[ぁ-ゖー]+", alias) for alias in aliases):
            raise ValueError(f"Row {line_number}: invalid alternate reading")
        if len(set([kana, *aliases])) != len(aliases) + 1:
            raise ValueError(f"Row {line_number}: duplicate reading")
        for sentence in (read, write):
            context = normalized_context(sentence)
            if sentence.count("□") != 1 or word in sentence or context in contexts:
                raise ValueError(f"Row {line_number}: invalid, revealing or duplicate example")
            contexts.add(context)
        if re.fullmatch(r"[0-9]{10}", source):
            source = f"https://www.kanjipedia.jp/kanji/{source}"
        if not note.strip() or not re.fullmatch(
            r"https://(?:www\.kanjipedia\.jp/kanji/[0-9]{10}|kanji\.jitenon\.jp/kanji[a-z]*/[0-9]+)",
            source,
        ):
            raise ValueError(f"Row {line_number}: missing explanation or individual dictionary entry URL")
        row_key = f"{encoded[0]-0xA0:02d}-{encoded[1]-0xA0:02d}"
        rows[word] = {
            "id": f"{ord(word):x}", "word": word, "kana": kana, "anchor": word,
            "sense": note, "readContext": read, "writeContext": write, "note": note,
            "sources": [source],
            "jis": f"{level}-{row_key}",
        }
        if aliases:
            rows[word]["acceptedReadings"] = aliases
    if not rows:
        raise ValueError("No practice rows")
    return sorted(rows.values(), key=lambda row: row["jis"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("round", type=int)
    parser.add_argument("first_set", type=int)
    parser.add_argument("--include-first-level", action="store_true")
    args = parser.parse_args()
    if min(args.round, args.first_set) <= 0:
        parser.error("round and first_set must be positive")
    sys.stdin.reconfigure(encoding="utf-8-sig")
    ledger = (REPO / "kanken1" / "coverage.tsv").read_text(encoding="utf-8-sig")
    prior_targets = {line.split("\t")[1] for line in ledger.splitlines()[1:] if line}
    try:
        rows = prepare(sys.stdin, prior_targets, args.include_first_level)
    except ValueError as error:
        parser.error(str(error))
    print("import {buildSpecialistPractice} from './specialist-practice.mjs';")
    print("\n// 辞典の個別項目で確認した一字をJIS水準と区点の順に並べる。")
    print("const rows = [")
    for row in rows:
        print("  " + json.dumps(row, ensure_ascii=False, separators=(",", ":")) + ",")
    print("];")
    print(f"\nconst prefix = 'r{args.round}-';")
    print("const evidence = new Map(rows.map(({id,sources,jis})=>[prefix+id,{sources,jis}]));")
    print(f"export const specialistRound{args.round}Practice = buildSpecialistPractice(rows,{args.first_set},prefix)")
    print("  .map(question=>({...question,practiceInOrder:true,...evidence.get(question.lexicalPair)}));")


if __name__ == "__main__":
    main()
