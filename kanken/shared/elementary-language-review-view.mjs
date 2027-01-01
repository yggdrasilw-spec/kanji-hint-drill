import {elementaryLanguageErrors,elementaryLanguagePractice,kanaSkillLabels} from './elementary-language-review.mjs?v=elementary-writing-review';
import {vocabularyDefinition} from './kanken-vocabulary-hints.mjs?v=elementary-language-review';

function node(tag,text,className) {
  const item=document.createElement(tag);
  if (text) item.textContent=text;
  if (className) item.className=className;
  return item;
}

function button(text,activate) {
  const action=node('button',text);
  action.type='button';
  action.onclick=activate;
  return action;
}

const localDefinitions={
  '二人/ふたり':'一人と、もう一人を あわせた 人の かず。',
  '教室/きょうしつ':'学校で、べんきょうする へや。',
  '白鳥/はくちょう':'首の ながい、大きな 水どり。白い ものが よく 見られます。',
  '毛糸/けいと':'セーターや ぼうしを あむのに つかう、やわらかい いと。',
  '小石/こいし':'手に のる くらいの、小さな 石。',
  '中火/ちゅうび':'よわ火と つよ火の、まんなか くらいの 火。',
  '雨音/あまおと':'雨が 地めんや やねに あたる 音。',
};

function spellingNote(target) {
  const {left,letter,kind}=target;
  if (kind==='small-y') return '「'+left.at(-1)+'」のあとに、小さい「'+letter+'」をつけます。';
  if (kind==='small-tsu') return '音が いったん 止まるところに、小さい「っ」を書きます。';
  if (kind==='long') return 'このことばでは「'+left.at(-1)+'」のあとに「'+letter+'」を書きます。';
  if (kind==='daku') return '「'+letter+'」は、だく点（゛）のある かなです。';
  if (kind==='handaku') return '「'+letter+'」は、小さい丸（゜）のある かなです。';
  return '';
}

export function renderElementaryLanguageReview(result,byId,getCandidates,openQuestion,begin) {
  const errors=elementaryLanguageErrors(result,byId);
  if (!errors.length) return null;
  const candidates=getCandidates();
  const panel=node('div');
  const headings={
    reading:'ことば全体の 読みをふくしゅう',
    kana:'かなの あなうめをふくしゅう',
    writing:'ことば全体の 書き取りをふくしゅう',
    okurigana:'送り仮名をふくしゅう',
  };
  for (const [family,entries] of Map.groupBy(errors,error=>error.target.family)) {
    const section=node('section','','kanji-review');
    const title=node('h2',headings[family]);
    title.id='elementary-language-review-'+family;
    section.setAttribute('aria-labelledby',title.id);
    const list=node('ul','','kanji-review-list');
    for (const {target,refs} of entries) {
      const item=node('li','','kanji-review-item');
      item.dataset.languageReviewKey=target.key;
      const first=refs[0];
      const label=target.word+(family==='kana'?'・'+kanaSkillLabels[target.kind]:'');
      item.append(node('strong',label));
      item.append(node('p',refs.map(({rowIndex,index,group})=>'問題'+(rowIndex+1)+(group?'の'+(index+1):'')).join('・')));
      const details=node('details');
      const meaning=vocabularyDefinition(target.word,target.reading)||localDefinitions[target.word+'/'+target.reading];
      const writing=family==='writing'||family==='okurigana';
      const summary=writing ? 'ことばの 書き方を確かめる' : meaning?'読みと いみを確かめる':'ことばの 読みを確かめる';
      details.append(node('summary',summary),
        node('p',target.word+'（'+target.reading+'）'));
      if (family==='kana') {
        details.append(node('p',target.left+'□'+target.right+' の □には「'+target.letter+'」が 入ります。'));
        const reason=spellingNote(target);
        if (reason) details.append(node('p',reason));
      } else if (family==='okurigana') {
        details.append(node('p','「'+target.stem+'」は 漢字の「'+target.kanji+'」。そのあとに「'+target.tail+'」を書きます。'));
        if (target.givenKanji) details.append(node('p','この形式では 最初に 漢字の手がかりが 出ます。'));
      } else if (family==='writing') {
        details.append(node('p','このことばは、漢字 '+target.boxes+'字で 書きます。'));
      } else if (target.aliases.length>1) {
        details.append(node('p','記録されている読み　'+target.aliases.join('・')));
      }
      if (meaning) details.append(node('p',meaning));
      if (target.note) details.append(node('p',target.note));
      details.append(button('元の問題で 使い方を見る',()=>openQuestion(first.q.id)));
      item.append(details);
      for (const mode of ['same','other']) {
        const questions=elementaryLanguagePractice(candidates,target,mode,mode==='same'?1:3);
        const text=mode==='same' ? (writing?'同じことばを別の文で書く':'同じことばを別の文で練習') :
          family==='kana' ? '別のことばで同じかなの練習' :
            family==='okurigana' ? '別のことばの送り仮名を練習' :
              family==='writing' ? '別のことばを書き取る' :
            target.kind==='place' ? '別の地名の読みを練習' : '別のことばの読みを練習';
        if (!questions.length) {
          if (mode==='same') item.append(node('p','同じことばは、上の「確かめる」から見直せます。'));
          else item.append(node('p','この種類の 別の練習問題は ありません。'));
          continue;
        }
        const slot='language/'+first.q.id+'/'+first.index+'/'+mode;
        const action=button(text,()=>begin(questions,slot));
        action.dataset.elementaryReviewSlot=slot;
        action.setAttribute('aria-label',label+'：'+text);
        item.append(action);
      }
      list.append(item);
    }
    section.append(title,list);
    panel.append(section);
  }
  return panel;
}
