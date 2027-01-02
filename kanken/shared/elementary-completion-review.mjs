
import {completionNotes} from './elementary-completion-notes.mjs';

const longO=/^[おこごそぞとどのほぼぽもよろをょ]$/u;
const choiceRows=[
 ['王子','おうじ','おおじ','王さまの 子ども。'],
 ['人口','じんこう','じんこお','ある ところに すむ 人の かず。'],
 ['水が かたく なった もの','こおり','こうり','つめたく なって かたく なった 水。'],
 ['大ごえ','おおごえ','おうごえ','とおくの 人にも とどく 大きな こえ。'],
 ['子どもの せが のびること','せいちょう','せえちょう','からだなどが 大きく なること。'],
 ['たしざんや ひきざん','けいさん','けえさん','かずを あわせたり、ひいたりすること。'],
 ['がめんで 見る おはなし','えいが','ええが','うごく えや 音を みんなで たのしむこと。'],
 ['夕がた','ゆうがた','ゆーがた','日が しずみかける ころ。'],
 ['おひるに 学校で たべる ごはん','きゅうしょく','きゅーしょく','学校で みんなに くばる ごはん。'],
 ['タイヤに 空気を 入れる どうぐ','くうきいれ','くーきいれ','ボールや タイヤに くう気を 入れる どうぐ。'],
 ['ことばの いみを しらべる 本','じしょ','ぢしょ','しらない ことばを さがす 本。'],
 ['はなから 出る ち','はなぢ','はなじ','「はな」と「ち」を あわせると、「はなぢ」になります。'],
 ['こしを かがめる あいさつ','おじぎ','おぢぎ','こしを かがめて あいさつすること。'],
 ['九','きゅう','きゆう','八の つぎの かず。'],
 ['でん車','でんしゃ','でんしや','せんろを はしり、人を はこぶ のりもの。'],
];

function spellingSkill(answer,wrong){
  const left=[...answer],right=[...wrong];
  let index=0;
  while(index<left.length && left[index]===right[index])index++;
  const a=left[index],b=right[index];
  if([a,b].includes('ー'))return 'long-mark';
  if ((a==='お'&&b==='う')||(a==='う'&&b==='お')){
    if(a==='お' && b==='う' && !longO.test(left[index-1]||''))return null;
    return 'long-o';
  }
  if ((a==='い'&&b==='え')||(a==='え'&&b==='い'))return 'long-e';
  if (['じぢ','ぢじ','ずづ','づず'].includes(a+b))return 'ji-zu';
  if ([a,b].includes('っ'))return 'small-tsu';
  if ([a,b].some(char=>char&&'ゃゅょ'.includes(char)))return 'small-y';
  return a&&b&&a.normalize('NFD')[0]===b.normalize('NFD')[0] ? 'voicing' : null;
}

export function elementaryCompletionTarget(q,p){
  const {sectionId:section}=q;
  if (['four-kanji','three-kanji'].includes(section) && p.type==='handwriting' && p.boxes===1 && p.reading){
    const word=(p.before||'')+p.answer+(p.after||'');
    const count=section==='four-kanji'?4:3;
    if ([...word].length!==count || !/^\p{Unified_Ideograph}+$/u.test(word))return null;
    return {section,kind:'completion',word,answer:p.answer,reading:p.reading,
      index:[...(p.before||'')].length,explanation:completionNotes.get(word)};
  }
  if (section==='sec4-kana' && p.subtype==='kana-spelling-2choice' && p.choices?.length===2 && p.choices.includes(p.answer)){
    const skill=spellingSkill(p.answer,p.choices.find(choice=>choice!==p.answer)||'');
    return skill && {section,kind:'kana-spelling',skill,word:p.word,answer:p.answer,explanation:p.explanation};
  }
  return null;
}

export function elementaryKanaSpellingPractice(bank){
  if(bank.kankenGrade!==10)return [];
  return choiceRows.map(([word,answer,wrong,meaning],i)=>({
    id:'k10-review-kana-spelling-'+(i+1),sectionId:'sec4-kana',grade:1,type:'reading-choice',
    subtype:'kana-spelling-2choice',word,answer,choices:[answer,wrong],practiceOnly:true,
    explanation:meaning+' 「'+answer+'」と かきます。',
  }));
}
