from pathlib import Path
import json, re, sys
import pymupdf

def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))

def extract(doc, first, last):
    return list(dict.fromkeys(
        word[4]
        for page in range(first - 1, last)
        for word in doc[page].get_text('words')
        if re.fullmatch(r'[\u4e00-\u9fff]', word[4])
    ))

with pymupdf.open(sys.argv[1]) as doc:
    existing = set()
    for first,last,expected,size in [
        (2,7,load('data/curriculum.json')['glyphs'],1026),
        (8,9,load('kanken/data/upper-allocation.json')['4'],313),
        (10,11,load('kanken3/data/allocation.json'),284),
        (12,13,load('kanken-pre2/data/allocation.json'),328),
        (14,15,None,185),
    ]:
        chars = extract(doc,first,last)
        assert len(chars)==size and not existing.intersection(chars), (first,last,len(chars))
        if expected is not None:
            assert set(chars)==set(expected), (first,last)
        existing.update(chars)
        print(f'{first}-{last}: {size}; cumulative {len(existing)}')
    data=Path('kanken2/data/allocation.json')
    if '--write' in sys.argv:
        data.write_text(json.dumps(''.join(chars),ensure_ascii=False)+'\n',encoding='utf-8')
    else:
        assert list(load(data))==chars
    print(''.join(chars))
