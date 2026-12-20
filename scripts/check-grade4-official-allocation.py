"""Verify the shipped allocation against pages 2–9 of the official 2020 PDF."""
import argparse
import json
from pathlib import Path
import re
import pymupdf

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("pdf", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]

def read_json(path):
    return json.loads((root / path).read_text(encoding="utf8"))

def read_allocation(document, pages):
    result = []
    for index in pages:
        table = document[index].get_text().split("日本漢字能力検定　級別漢字表", 1)[0]
        without_variants = re.sub(r"〔[^〕]*〕", "", table)
        result.extend(re.findall(r"[\u3400-\u4dbf\u4e00-\u9fff]", without_variants))
    assert len(set(result)) == len(result), "同じ字種が表に二度現れています"
    return set(result)

with pymupdf.open(args.pdf) as document:
    elementary = read_allocation(document, range(1, 7))
    new = read_allocation(document, range(7, 9))
assert len(elementary) == 1026 and elementary == set(read_json("data/curriculum.json")["glyphs"])
assert len(new) == 313 and new == set(read_json("kanken/data/upper-allocation.json")["4"])
assert not (elementary & new)
print(f"5級まで {len(elementary)}字、4級新出 {len(new)}字、累計 {len(elementary | new)}字")
