import {kanjiReviewReasons} from './kanji-review.mjs?v=fixed-context-finish';

const dateTime = value => new Date(value).toLocaleString('ja-JP',{dateStyle:'short',timeStyle:'short'});
const skills = {reading:'読み',writing:'書き',radical:'部首',other:'その他の形式'};
const status = skill => skill.repeat ? 'つまずきが続く' : skill.wrong ? 'もう一度' :
  skill.correct ? '今回できた' : '未確認';

function el(tag,text,cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function button(text,action) {
  const node = el('button',text);
  node.type = 'button';
  node.onclick = action;
  return node;
}

function fold(title) {
  const details = el('details');
  details.append(el('summary',title));
  return details;
}

export function renderKanjiReview(model, result, grade, practiceFor, openQuestion, {label,priorLabel,wrongOnly = false,focusSkills = []} = {}) {
  const block = el('section',null,'kanji-review');
  const title = el('h2','漢字ごとの ふりかえり');
  title.id = 'kanji-review-title';
  block.setAttribute('aria-labelledby',title.id);
  block.append(title,el('p','次の練習に使う目安です。'));
  if (Number.isFinite(result.date)) block.append(el('p',dateTime(result.date)+(label && !result.mock ? ' の練習' : ' の模試'),'kanji-review-count'));
  if (!model.recorded) block.append(el('p','前の記録には、字ごとの正誤をたしかめる情報がありません。'));
  const group = model.groups.find(row=>row.grade === grade);
  if (!group) return block;
  for (const focusSkill of wrongOnly ? [undefined] : focusSkills) {
    const mistakes = model.groups.flatMap(row=>row.asked).filter(entry=>
      focusSkill ? entry.skills.get(focusSkill)?.wrong : [...entry.skills.values()].some(skill=>skill.wrong));
    if (mistakes.length) {
      const heading = {radical:'まちがえた部首を練習',reading:'まちがえた読みを練習',writing:'まちがえた書き取りを練習'}[focusSkill] || '誤答した字を練習';
      block.append(el('h3',heading),entryList(mistakes,true,true,focusSkill));
    }
  }
  block.append(el('h3',label || '小学'+grade+'年の漢字'));
  block.append(el('p','今回出題 '+group.asked.length+'字 ／ 配当 '+group.total+'字。未確認 '+group.unknown+
    '字（出題された字のうち）。'+(model.recorded ? '未出題 ' : 'この記録に出題の情報がない字 ')+group.unasked.length+'字。','kanji-review-count'));
  if (group.asked.length) block.append(entryList(group.asked.slice(0,6),true));
  else block.append(el('p',label ? '今回、新出漢字の出題はありません。' : 'この学年で確認できる出題はありません。'));

  const detail = fold(label ? '新出漢字の詳しい記録' : 'この学年のくわしい記録');
  if (group.asked.length) detail.append(entryList(group.asked,false));
  if (group.unasked.length) {
    const remaining = fold((model.recorded ? '未出題 ' : '出題の記録なし ')+group.unasked.length+'字');
    remaining.append(el('p',group.unasked.join('、'),'kanji-review-unasked'));
    detail.append(remaining);
  }
  block.append(detail);

  const others = fold(label ? priorLabel || '5級までに習った漢字' : 'ほかの学年');
  for (const row of model.groups.filter(row=>label ? row.grade !== grade : row.grade<grade).sort((a,b)=>Number(Boolean(b.label))-Number(Boolean(a.label)) || b.grade-a.grade)) {
    const section = fold((row.label || '小学'+row.grade+'年')+'　出題 '+row.asked.length+'字 ／ 配当 '+row.total+'字');
    section.append(el('p','未確認 '+row.unknown+'字（出題された字のうち）。'+
      (model.recorded ? '未出題 ' : '出題の記録なし ')+row.unasked.length+'字。'));
    if (row.asked.length) section.append(entryList(row.asked,false));
    if (row.unasked.length) {
      const remaining = fold(model.recorded ? '未出題の漢字' : '出題の記録がない漢字');
      remaining.append(el('p',row.unasked.join('、'),'kanji-review-unasked'));
      section.append(remaining);
    }
    others.append(section);
  }
  if (label || grade > 1) block.append(others);

  if (model.followups.size > 0) {
    const more = fold('字ごとの正誤が分からない問題');
    for (const [reason,questions] of model.followups) {
      const reasonDetails = fold(kanjiReviewReasons[reason]+'（'+questions.size+'問）');
      const list = el('ul');
      for (const {id,word,note} of questions.values()) {
        const row = el('li');
        row.append(button(word ? '「'+word+'」の問題を見る' : '問題を見る',()=>openQuestion(id)));
        if (note) row.append(el('p',note));
        list.append(row);
      }
      reasonDetails.append(list);
      more.append(reasonDetails);
    }
    block.append(more);
  }
  return block;

  function entryList(entries,compact,onlyMistakes = false,onlySkill) {
    const list = el('ul',null,'kanji-review-list');
    for (const entry of entries) {
      const item = el('li',null,'kanji-review-item');
      item.dataset.kanji = entry.char;
      item.append(el('strong',entry.char,'kanji-review-glyph'));
      const info = el('div');
      const linked = [];
      const ordered = [...entry.skills.values()].sort((a,b)=>Number(Boolean(b.wrong))-Number(Boolean(a.wrong)));
      for (const skill of ordered) {
        if ((onlyMistakes && !skill.wrong) || (onlySkill && skill.kind !== onlySkill)) continue;
        const line = skills[skill.kind]+'　'+status(skill);
        const evidence = [
          skill.wrong ? '誤答 '+skill.wrong+'欄' : '',
          skill.correct ? '正答 '+skill.correct+'欄' : '',
          skill.unknown ? '未確認 '+skill.unknown+'欄' : ''
        ].filter(Boolean).join('・');
        info.append(el('p',line+'（'+evidence+'）'));
        if (!compact) {
          if (skill.repeat) {
            const recent = Math.max(...skill.priorDates);
            info.append(el('p','別の模試でも誤答（'+dateTime(recent)+'）。'));
          }
          const ref = skill.refs.find(row=>row.status==='wrong') || skill.refs[0];
          info.append(button(skills[skill.kind]+'の問題を見る',()=>openQuestion(ref.id)));
        }
        if (!wrongOnly || skill.wrong) {
          const practice = practiceFor(entry.char,skill.kind);
          if (practice) linked.push({practice,kind:skill.kind});
          else if (skill.wrong && skill.kind !== 'other') info.append(el('p','この字の'+skills[skill.kind]+'の別問題はありません。'));
        }
      }
      item.append(info);
      for (const {practice,kind} of compact && !onlyMistakes ? linked.slice(0,1) : linked) {
        const message = el('p');
        message.hidden = true;
        message.setAttribute('role','status');
        const action = button('この字を練習（'+skills[kind]+'）',()=>practice(action,text=>{
          message.hidden = !text;
          message.textContent = text;
        }));
        action.setAttribute('aria-label',entry.char+'を練習（'+skills[kind]+'）');
        item.append(action);
        info.append(message);
      }
      list.append(item);
    }
    return list;
  }
}
