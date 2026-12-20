
"""Verify the official allocation and audit the practice bank's focus readings."""
import argparse
import json
from pathlib import Path
import re
import subprocess
from html import unescape

import pymupdf

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("allocation", type=Path)
parser.add_argument("joyo_index", type=Path)
args = parser.parse_args()

def read_json(path):
    return json.loads((root / path).read_text(encoding="utf-8-sig"))

def allocation_on_pages(document, pages):
    characters = []
    for page in pages:
        text = document[page].get_text().split("日本漢字能力検定　級別漢字表",1)[0]
        characters += re.findall(r"[\u3400-\u4dbf\u4e00-\u9fff]",re.sub(r"〔[^〕]*〕","",text))
    assert len(characters)==len(set(characters)), pages
    return set(characters)

with pymupdf.open(args.allocation) as document:
    official = [allocation_on_pages(document,range(a,b)) for a,b in [(1,7),(7,9),(9,11)]]
local = [set(read_json("data/curriculum.json")["glyphs"]),
         set(read_json("kanken/data/upper-allocation.json")["4"]),
         set(read_json("kanken3/data/allocation.json"))]
assert [len(group) for group in official] == [1026,313,284]
for expected,actual in zip(official,local):
    assert actual==expected, (expected-actual,actual-expected)
assert len(set.union(*official))==1623

raw=args.joyo_index.read_bytes()
try:
    html=raw.decode("utf8")
except UnicodeDecodeError:
    html=raw.decode("cp932")
index={}
for char,cell in re.findall(r'<tr><td><font size="7">(.)</font>[^<]*(?:<font[^>]*>[^<]*</font>)?</td>\s*<td>(.*?)</td>',html,re.S):
    index[char]={unescape(item).strip() for item in re.split(r"<br\s*/?>",cell) if unescape(item).strip()}

def hiragana(text):
    return "".join(chr(ord(char)-0x60) if "ァ"<=char<="ヶ" else char for char in text)

node_source = "import {grade3Practice,firstGrade3Paper} from './kanken3/questions.mjs';" \
              "console.log(JSON.stringify({practice:grade3Practice,mock:firstGrade3Paper.questions}));"
bank=json.loads(subprocess.check_output(
    ["node","--input-type=module","-e",node_source],cwd=root,encoding="utf8"
))
covered={}
for q in bank["practice"]:
    char=q.get("targetChar")
    if not char:
        continue
    focus=q["focusReading"]
    matches=sorted(label for label in index[char] if hiragana(label).startswith(focus))
    assert matches,(q["id"],char,focus,index[char])
    entries=covered.setdefault(char,{"reading":[],"sentence-writing":[]})
    entries[q["sectionId"]].append({
        "id":q["id"],"word":q["lessonWord"],"focusKana":focus,"joyoReadingCandidates":matches,
        "context":q["before"]+"【"+q["lessonWord"]+"】"+(
            q["after"] if q["sectionId"]=="reading" else q["after"][len(q["lessonWord"])-q["boxes"]:]
        ),
    })
assert len(covered)==39 and len(set(covered)&official[-1])==35
assert all(len({q["context"] for q in pool})>=2 for entries in covered.values() for pool in entries.values())
whole_words={"乙女","風邪"}
whole_word_inventory={q["target"] if q["type"]=="reading-choice" else q.get("word"):
                      q["answer"] if q["type"]=="reading-choice" else q["reading"]
                      for q in bank["mock"] if (q.get("target") or q.get("word")) in whole_words}
mock_answers={}
for section in ("homophone","kanji-identification","relations","okurigana","four-kanji","correction","sentence-writing"):
    items=[part for q in bank["mock"] if q["sectionId"]==section for part in q.get("items",[q])]
    answers=[part["answer"][-1:] if section=="correction" else part["answer"] for part in items]
    mock_answers[section]={"newTargets":sum(bool(set(answer)&official[-1]) for answer in answers),"items":len(items)}

print(json.dumps({
    "officialAllocationExact":True,
    "allocationCounts":[len(group) for group in official],
    "practiceQuestions":len(bank["practice"]),
    "primaryCharacters":{"new":35,"prior":4},
    "newWithDistinctFocusReadings":sum(
        len({q["focusKana"] for pool in covered[char].values() for q in pool})>=2
        for char in covered if char in official[-1]
    ),
    "newWithDistinctFocusReadingsByForm":{form:sum(
        len({q["focusKana"] for q in covered[char][form]})>=2 for char in covered if char in official[-1]
    ) for form in ("reading","sentence-writing")},
    "wholeWordReadingsInMock":whole_word_inventory,
    "mockAnswersContainingNewKanji":mock_answers,
    "coverage":covered,
},ensure_ascii=False,indent=2))
