"""Check the sound of both characters at the corrected position in a 準1級 compound.

Usage: python -B scripts/audit-pre1-correction.py KANJIDIC2.xml.gz JMdict_e.gz
Use --match to select a new batch's question IDs. Dictionary files are local inputs.
「要確認」 covers dictionary omissions and readings that need manual review.
Existing homophones are reported separately because only context can rule them out.
"""

import argparse
from collections import Counter
import gzip
from itertools import product
import json
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
KATAKANA_TO_HIRAGANA = {code: code - 0x60 for code in range(0x30A1, 0x30F7)}
VOICED = dict(zip("かきくけこさしすせそたちつてとはひふへほ", "がぎぐげござじずぜぞだぢづでどばびぶべぼ"))
P_SOUND = dict(zip("はひふへほ", "ぱぴぷぺぽ"))
K_SOUND = set("かきくけこ")
GEMINATE_AFTER_T = K_SOUND | set("さしすせそたちつてとぱぴぷぺぽ")
# 漠の表外音。漢字ペディア https://www.kanjipedia.jp/kanji/0005651000
SUPPLEMENTAL_READINGS = {"漠": {"まく"}}


def elements(path, element_name):
    with gzip.open(path, "rb") if str(path).endswith(".gz") else open(path, "rb") as data:
        parser = iter(ET.iterparse(data, events=("start", "end")))
        _, root = next(parser)
        for event, element in parser:
            if event == "end" and element.tag == element_name:
                yield element
                root.remove(element)


def readings(path):
    result = {}
    for entry in elements(path, "character"):
        char = entry.findtext("literal")
        japanese = (
            item.text.translate(KATAKANA_TO_HIRAGANA).strip("-").split(".")[0]
            for item in entry.findall("reading_meaning/rmgroup/reading")
            if item.get("r_type") in {"ja_on", "ja_kun"}
        )
        result[char] = {reading for reading in japanese if reading} | SUPPLEMENTAL_READINGS.get(char, set())
    return result


def compound_readings(path, targets):
    result = {}
    for entry in elements(path, "entry"):
        words = {item.text for item in entry.findall("k_ele/keb")} & targets
        for word in words:
            for item in entry.findall("r_ele"):
                restrictions = {item.text for item in item.findall("re_restr")}
                if (not restrictions or word in restrictions) and item.find("re_nokanji") is None:
                    result.setdefault(word, set()).add(item.findtext("reb"))
    return result


def app_questions(pattern):
    data = subprocess.check_output(
        ["node", "--input-type=module", "-e", """
        import {practiceItems} from './kanken-pre1/questions.mjs';
        console.log(JSON.stringify(practiceItems.filter(q=>q.sectionId==='correction')));
        """],
        cwd=ROOT,
        encoding="utf8",
    )
    return [question for question in json.loads(data) if pattern.search(question["id"])]


def question_target(question):
    lead, _, detail = question["explanation"].partition("。")
    explicit = re.search(r"　(\S+)（([ぁ-ゖー]+)）$", lead)
    if explicit:
        word, kana = explicit.groups()
        return word, kana
    legacy = re.match(r"([一-龯]{2,})は", detail)
    if legacy:
        return legacy[1], None
    return "", None


def surfaces(segments):
    # Keep the underlying readings. Test common sound changes only against
    # the whole dictionary reading of the corrected compound.
    prefixes = {""}
    for index, segment in enumerate(segments):
        variants = {segment}
        if index:
            previous = segments[index - 1]
            if previous.endswith(("ん", "つ", "ち")) and segment[0] in P_SOUND:
                variants.add(P_SOUND[segment[0]] + segment[1:])
            if segment[0] in VOICED:
                variants.add(VOICED[segment[0]] + segment[1:])
        updated = set()
        for prefix in prefixes:
            for sound in variants:
                updated.add(prefix + sound)
                if prefix and (
                    prefix[-1] in "ちつ" and sound[0] in GEMINATE_AFTER_T
                    or prefix[-1] in "きく" and sound[0] in K_SOUND
                ):
                    updated.add(prefix[:-1] + "っ" + sound)
        prefixes = updated
    return prefixes


def evaluate(question, target, kana, characters, dictionary):
    wrong, right = question["answer"]
    if target.count(right) != 1:
        return "要確認", kana or "", "", ""
    position = target.index(right)
    misspelling = target[:position] + wrong + target[position + 1:]
    if question["word"].count(misspelling) != 1:
        return "要確認", kana or "", misspelling, ""
    lexical_readings = dictionary.get(target, set())
    candidates = {kana} & lexical_readings if kana else lexical_readings
    correct_segments = product(*(characters.get(char, {char} if re.fullmatch(r"[ぁ-ゖ]", char) else set()) for char in target))
    fits = [(segments, surfaces(segments) & candidates) for segments in correct_segments]
    fits = [(segments, word_readings) for segments, word_readings in fits if word_readings]
    matched = set()
    for segments, word_readings in fits:
        for wrong_sound in characters.get(wrong, set()):
            replaced = segments[:position] + (wrong_sound,) + segments[position + 1:]
            for word_reading in surfaces(replaced) & word_readings:
                matched.add((word_reading, wrong_sound, segments[position]))
    if matched:
        documented = ",".join(f"{word_reading}:{mistake}/{answer}" for word_reading, mistake, answer in sorted(matched))
        return ("誤字も辞書に存在" if misspelling in dictionary else "一致"), kana or "/".join(sorted(candidates)), misspelling, documented
    if fits:
        return "不一致候補", kana or "/".join(sorted(candidates)), misspelling, "/".join(sorted({parts[position] for parts, _ in fits}))
    return "要確認", kana or "/".join(sorted(lexical_readings)), misspelling, ""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kanjidic")
    parser.add_argument("jmdict")
    parser.add_argument("--match", default=".")
    parser.add_argument("--allow-dictionary-homophones", action="store_true",
                        help="report established homophones without failing after context review")
    parser.add_argument("--all", action="store_true", help="include rows that pass")
    args = parser.parse_args()
    questions = app_questions(re.compile(args.match))
    if not questions:
        parser.error("no practice questions matched")
    targets = set()
    for question in questions:
        target, _ = question_target(question)
        wrong, right = question["answer"]
        if target:
            targets.update([target, target.replace(right, wrong, 1)])
    characters = readings(args.kanjidic)
    dictionary = compound_readings(args.jmdict, targets)
    counts = Counter()
    print("判定\t問題ID\t誤字語\t正しい語\t熟語の読み\t該当音（誤字/正字）\t誤字の辞書音訓\t正字の辞書音訓")
    for question in questions:
        target, kana = question_target(question)
        status, word_reading, misspelling, sounds = evaluate(question, target, kana, characters, dictionary)
        counts[status] += 1
        if args.all or status != "一致":
            wrong, right = question["answer"]
            print("\t".join([status, question["id"], misspelling, target, word_reading, sounds,
                             "/".join(sorted(characters.get(wrong, []))),
                             "/".join(sorted(characters.get(right, [])))]))
    print("計", len(questions), dict(counts))
    accepted = counts["一致"]
    if args.allow_dictionary_homophones:
        accepted += counts["誤字も辞書に存在"]
    return int(len(questions) != accepted)


if __name__ == "__main__":
    raise SystemExit(main())
