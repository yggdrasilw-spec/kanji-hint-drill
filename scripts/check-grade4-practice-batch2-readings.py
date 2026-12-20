
"""Check canonical readings and their displayed kana against the official table."""
import argparse
from html import unescape
import json
from pathlib import Path
import re
import subprocess
import unicodedata

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("html", type=Path, help="Agency for Cultural Affairs Joyo index HTML")
parser.add_argument("--batch3", action="store_true", help="also check sets 18–24")
parser.add_argument("--coverage", action="store_true", help="also check sets 18–35")
parser.add_argument("--second-context", action="store_true", help="also check sets 18–43")
parser.add_argument("--finish", action="store_true", help="also check all finishing sets loaded by the manifest")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
table = args.html.read_bytes()
try:
    table = table.decode("utf-8")
except UnicodeDecodeError:
    table = table.decode("cp932")

readings = {}
for char, cell in re.findall(r'<tr><td><font size="7">(.)</font>[^<]*(?:<font[^>]*>[^<]*</font>)?</td>\s*<td>(.*?)</td>', table, re.S):
    values = re.split(r"<br\s*/?>", cell)
    readings[char] = {unescape(v).strip() for v in values if unescape(v).strip()}

sources = [(11, 17)]
if args.batch3 or args.coverage or args.second_context or args.finish:
    sources.append((18, 24))
if args.coverage or args.second_context or args.finish:
    sources.extend([(25, 30), (31, 35)])
if args.second_context or args.finish:
    sources.append((36, 43))
imports = "".join(f"import {{practiceSets{a}To{b}}} from './kanken4/grade4-practice-sets-{a}-{b}.mjs';" for a, b in sources)
sets = ",".join(f"...practiceSets{a}To{b}" for a, b in sources)
if args.finish:
    imports += "import {finishingPracticeSets} from './kanken4/grade4-practice-finish.mjs';"
    sets += ",...finishingPracticeSets"
output = subprocess.check_output([
    "node", "--input-type=module", "-e", imports + f"console.log(JSON.stringify([{sets}]));",
], cwd=root, encoding="utf8")
questions = json.loads(output)

def morae(text):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in text)

# Only these items need surface forms beyond dictionary-prefix matching.
# Check the source word as well so changes cannot reuse an old exception.
exceptions = {
    "k4-x12-r-5339": ("一匹", "ひき", "ぴき"),
    "k4-x12-w-5339": ("匹敵", "ヒツ", "ひっ"),
    "k4-x15-w-66ff": ("両替", "かえる", "がえ"),
    "k4-x17-r-5c48": ("屈服", "クツ", "くっ"),
    "k4-x21-r-72e9": ("ぶどう狩り", "かり", "が"),
    "k4-x27-r-822c": ("一般", "ハン", "ぱん"),
    "k4-x28-r-8ce6": ("月賦", "フ", "ぷ"),
    "k4-x28-w-8d8a": ("越冬", "エツ", "えっ"),
    "k4-x29-r-8f29": ("先輩", "ハイ", "ぱい"),
    "k4-x30-r-9063": ("気遣い", "つかう", "づか"),
    "k4-x37-r-5339": ("匹敵", "ヒツ", "ひっ"),
    "k4-x37-w-5339": ("三匹", "ひき", "びき"),
    "k4-x39-w-57f7": ("執筆", "シツ", "しっ"),
    "k4-x45-r-6577": ("屋敷", "しく", "しき"),
    "k4-x46-r-676f": ("一杯", "ハイ", "ぱい"),
    "k4-x46-w-676f": ("満杯", "ハイ", "ぱい"),
    "k4-x49-w-70c8": ("烈風", "レツ", "れっ"),
    "k4-x50-w-72e9": ("もみじ狩り", "かり", "が"),
    "k4-x56-r-822c": ("一般公開", "ハン", "ぱん"),
    "k4-x56-w-822c": ("一般道", "ハン", "ぱん"),
    "k4-x58-r-8ce6": ("割賦", "フ", "ぷ"),
    "k4-x58-w-8ce6": ("天賦", "フ", "ぷ"),
    "k4-x59-w-8e0f": ("踏切", "ふむ", "ふみ"),
    "k4-x59-w-8feb": ("ひっ迫", "ハク", "ぱく"),
    "k4-x60-w-9063": ("心遣い", "つかう", "づか"),
    "k4-x63-w-9aea": ("散髪", "ハツ", "ぱつ"),
}
def plain(text):
    return unicodedata.normalize("NFKC", text).strip()

for question in questions:
    char = question["targetChar"]
    label = plain(question["officialReading"])
    surface = question["targetReading"]
    context = question["before"] + char + question["after"]
    assert label in readings[char], (question["id"], char, label, readings[char])
    if question["id"] in exceptions:
        word, expected_label, expected_surface = exceptions[question["id"]]
        assert (label, surface) == (expected_label, expected_surface) and word in context, question["id"]
    else:
        assert morae(label).startswith(surface), (question["id"], label, surface)

assert {"コウ", "おりる", "ふる"} <= readings["降"]
print(f"{len(questions)}問、{len({q['targetChar'] for q in questions})}字の常用音訓と入力用かなを確認")
