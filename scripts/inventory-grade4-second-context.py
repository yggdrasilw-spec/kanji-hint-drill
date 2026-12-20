
"""Inventory grade 4 context gaps and match reviewed words to official Joyo readings."""
import argparse
from html import unescape
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
BANKS = [(4, 6), (7, 10), (11, 17), (18, 24), (25, 30), (31, 35)]
FORMS = ('reading', 'writing')
WHOLE_WORD = {'梅雨', '土産', '太刀'}
# Earlier sets store only the surface answer or a full word. These lookups are
# limited to individually checked words and inflections in the reviewed bank.
REVIEWED_LEGACY_READINGS = {
    ('k4-i-fill-isshoku','即'):'ソク',
    ('k4-x5-r-58ca','壊'):'こわれる',
    ('k4-r3-04','幅'):'はば',
    ('k4-x5-r-604b','恋'):'こい',
    ('k4-x5-r-6065','恥'):'はじ',
    ('k4-x5-w-6065','恥'):'はずかしい',
    ('k4-x8-r-629c','抜'):'ぬく',
    ('k4-r2-08','拍'):'ハク',
    ('k4-w1-04','柄'):'がら',
    ('k4-x7-r-6eb6','溶'):'とける',
    ('k4-x7-r-6f84','澄'):'すむ',
    ('k4-x7-r-6fc1','濁'):'にごる',
    ('k4-x7-r-716e','煮'):'にる',
    ('k4-x7-w-716e','煮'):'にる',
    ('k4-x6-r-7720','眠'):'ねむる',
    ('k4-x5-w-7a81','突'):'トツ',
    ('k4-w3-02','網'):'あみ',
    ('k4-r3-04','肩'):'かた',
    ('k4-x6-r-8131','脱'):'ぬぐ',
    ('k4-r3-01','躍'):'ヤク',
    ('k4-i-fill-akusen','闘'):'トウ',
    ('k4-i-fill-kiki','髪'):'ハツ',
}

def node(source):
    return json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', source], cwd=ROOT, encoding='utf8'
    ))

def questions():
    imports = "import {grade4Questions} from './kanken4/grade4-questions.mjs';"
    imports += ''.join(
        f"import {{practiceSets{a}To{b}}} from './kanken4/grade4-practice-sets-{a}-{b}.mjs';"
        for a, b in BANKS
    )
    arrays = ','.join(f'...practiceSets{a}To{b}' for a, b in BANKS)
    return node(imports + f'console.log(JSON.stringify([...grade4Questions,{arrays}]));')

def official_index(path):
    raw = path.read_bytes()
    try:
        html = raw.decode('utf8')
    except UnicodeDecodeError:
        html = raw.decode('cp932')
    index = {}
    row = r'<tr><td><font size="7">(.)</font>[^<]*(?:<font[^>]*>[^<]*</font>)?</td>\s*<td>(.*?)</td><td>(.*?)</td>'
    for char, label_cell, example_cell in re.findall(row, html, re.S):
        labels = re.split(r'<br\s*/?>', label_cell)
        examples = re.split(r'<br\s*/?>', example_cell)
        entries = {}
        for i, label in enumerate(labels):
            label = unescape(label).strip()
            if not label:
                continue
            example = re.sub(r'<[^>]*>', '', examples[i]) if i < len(examples) else ''
            words = re.split(r'[，、]', unescape(example))
            entries[label] = [word.strip().split('〔')[0] for word in words if char in word]
        index[char] = entries
    return index

def reference(char, q, word, readings):
    before = q.get('before') or ''
    after = q.get('after') or ''
    sentence = before + word + after
    position = len(before) + word.index(char)
    matches = {}
    for label, examples in readings.items():
        for example in examples:
            at = position - example.index(char)
            if len(example) > 1 and at >= 0 and sentence.startswith(example, at):
                matches[example] = label
    longest = max((len(word) for word in matches), default=0)
    exact = {word: label for word, label in matches.items() if len(word) == longest}
    labels = set(exact.values())
    label = q.get('officialReading') or REVIEWED_LEGACY_READINGS.get((q['id'],char))
    if not label and len(labels) == 1:
        label = next(iter(labels))
    if label:
        assert label in readings, (q['id'],char,label)
    kana = q.get('targetReading') or q.get('reading')
    if not kana and q['type']=='reading-choice':
        kana = q.get('answer')
    if not label and word == char and kana:
        hira = lambda s: ''.join(chr(ord(c)-0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)
        valid = [reading for reading in readings if hira(reading).startswith(hira(kana))]
        if len(valid) == 1:
            label = valid[0]
    return {
        'id':q['id'], 'markedText':word, 'sentence':before+'【'+word+'】'+after,
        'answer':q.get('answer'), 'displayedReading':kana, 'joyoReading':label,
        'officialWordMatches':list(exact), 'idiomWord':q.get('idiomWord'),
        **({'outsideJoyoReading':'しげる'} if (q['id'],char)==('k4-r3-05','繁') else {}),
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('official_html', type=Path)
    parser.add_argument('--compare-next', action='store_true', help='include the new forms and compare known readings')
    args = parser.parse_args()
    review = subprocess.check_output(
        ['node','scripts/audit-grade4-practice-batch2.mjs','--coverage','--per-character'],
        cwd=ROOT, encoding='utf8',
    )
    baseline = json.loads(review)['perCharacter']
    allocation = ROOT / 'kanken/data/upper-allocation.json'
    chars = json.loads(allocation.read_text(encoding='utf-8-sig'))['4']
    scope = set(chars) | json.loads((ROOT/'data/curriculum.json').read_text(encoding='utf-8-sig'))['glyphs'].keys()
    bank = questions()
    joyo = official_index(args.official_html)
    required = {char:{f:2-row[f+'Contexts'] for f in FORMS if row[f+'Contexts']<2}
                for char,row in baseline.items() if row['newInGrade4']}
    required = {char:forms for char,forms in required.items() if forms}
    assert len(bank)==702 and len(required)==283
    records = {char:{'missingContexts':forms,'forms':{form:[] for form in FORMS}} for char,forms in required.items()}
    lexical_readings = {}
    for q in bank:
        form = {'reading-choice':'reading','handwriting':'writing'}.get(q['type'])
        if not form:
            continue
        text = q.get('target') if form=='reading' else q.get('answer')
        if not text:
            continue
        if form=='reading' and text in WHOLE_WORD:
            lexical_readings[text] = [q['answer'], *q.get('acceptedReadings', [])]
            continue
        for char in set(q.get('targetChar') or text):
            if char in records:
                records[char]['forms'][form].append(reference(char,q,text,joyo[char]))
    for char, data in records.items():
        known_in_either = {item['joyoReading'] for form in FORMS for item in data['forms'][form]} - {None}
        for form in FORMS:
            existing = data['forms'][form]
            assert len(existing) == baseline[char][form+'Contexts'], (char,form)
            used = {item['joyoReading'] for item in existing} - {None}
            words = {word for item in existing for word in item['officialWordMatches']}
            unknown = [item['id'] for item in existing if not item['joyoReading']]
            options = {}
            for label, examples in joyo[char].items():
                grade_examples = [word for word in examples if word not in words and
                    all(c in scope for c in word if '\u3400' <= c <= '\u9fff')]
                if label not in used and grade_examples:
                    options[label] = grade_examples
            data['forms'][form] = {
                'existing':existing,'matchedReadings':sorted(used),'unresolvedIds':unknown,
                'unseenJoyoReadingsWithGradeExamples':options,
                'notMatchedInEitherForm':{label:words for label,words in options.items() if label not in known_in_either},
            }
    comparison = None
    if args.compare_next:
        items = node("import {practiceSets36To43} from './kanken4/grade4-practice-sets-36-43.mjs';"
                     "console.log(JSON.stringify(practiceSets36To43));")
        comparison = {form:{'newReadingInForm':0,'sameReading':0,'unresolved':0} for form in FORMS}
        newly_varied = set()
        for item in items:
            char = item['targetChar']
            form = 'reading' if item['type']=='reading-choice' else 'writing'
            data = records[char]['forms'][form]
            new = reference(char,item,char,joyo[char])
            label = new['joyoReading']
            if label in data['matchedReadings']:
                status = 'sameReading'
            elif data['unresolvedIds']:
                status = 'unresolved'
            else:
                status = 'newReadingInForm'
            forms = records[char]['forms']
            new_to_character = all(label not in forms[f]['matchedReadings'] and not forms[f]['unresolvedIds'] for f in FORMS)
            if new_to_character:
                newly_varied.add(char)
            data['added'] = {**new,'comparison':status,'newToCharacter':new_to_character}
            comparison[form][status] += 1
        comparison['charactersWithNewReadingAcrossForms'] = len(newly_varied)
    print(json.dumps({
        'baselineQuestions':len(bank), 'targetCharacters':len(required),
        'remainingForms':{f:sum(forms.get(f,0) for forms in required.values()) for f in FORMS},
        'wholeWordReadings':lexical_readings,
        'candidateNote':'Candidates use Joyo examples in grade scope. Where an old label is unresolved, absence from matchedReadings does not establish a new reading. Examples still need natural and unique contexts.',
        **({'comparison':comparison} if comparison is not None else {}),
        'characters':records,
    }, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    main()
