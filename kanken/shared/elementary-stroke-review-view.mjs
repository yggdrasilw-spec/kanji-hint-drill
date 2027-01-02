import {kanjivgView} from '../../shared/kanjivg-view.mjs';
import {elementaryStrokeErrors,strokeEndingExamples,strokePracticeGlyphs,strokePracticeQuestion} from './elementary-stroke-review.mjs?v=elementary-completion';
import {shuffle} from './kanken-runner.mjs';

function node(tag,text) {
  const element=document.createElement(tag);
  if (text) element.textContent=text;
  return element;
}

function button(text,click) {
  const element=node('button',text);
  element.type='button';
  element.addEventListener('click',click);
  return element;
}

function diagram(curriculum,char,options,width=92) {
  const svg=kanjivgView(curriculum.glyphs[char].paths,options);
  svg.setAttribute('width',width);
  svg.setAttribute('height',width);
  return svg;
}

function practice(panel,title,question,curriculum) {
  const heading=node('h3',title);
  const order=question.kind==='order';
  const ending=question.kind==='ending';
  const prompt=order ? '「'+question.char+'」の '+question.answer+'画目が太い図はどれ？' :
    ending ? '太い画の 終わり方は どれ？' : '全部で '+question.count+'画の漢字はどれ？';
  const status=node('p');
  status.setAttribute('role','status');
  const explanation=node('div');
  const options=node('div');
  options.className='choices';
  options.setAttribute('role','group');
  options.setAttribute('aria-label',prompt);
  const choices=shuffle(question.options).map((value,index)=>{
    const label=ending?value:['A','B','C'][index];
    const char=order||ending ? question.char : value;
    const option=button(label,()=>{
      for (const choice of choices) choice.setAttribute('aria-pressed',String(choice===option));
      if (value!==question.answer) {
        if (ending) {
          status.textContent='太い画の先を よく見て、もう一度選んでみよう。';
          return;
        }
        status.textContent=label+'は '+(order ? value+'画目が太い図です。' : curriculum.glyphs[char].paths.length+'画です。')+
          ' もう一度選んでみよう。';
        return;
      }
      status.textContent=label+'が正解です。'+(ending ? '太い画の終わりは「'+value+'」です。' : order ? '太い線は '+value+'画目です。' :
        '「'+char+'」は全部で '+question.count+'画です。');
      for (const choice of choices) if (choice!==option) choice.disabled=true;
      explanation.replaceChildren(diagram(curriculum,char,{highlight:ending?question.stroke:order?value:undefined,animate:true,
        label:char+'の書き順'}));
    });
    option.dataset.strokePracticeOption=String(value);
    option.setAttribute('aria-label',ending?label:label+' '+(order ? 'の図' : char));
    option.setAttribute('aria-pressed','false');
    if (!ending) option.append(diagram(curriculum,char,{highlight:order ? value : undefined,label:char+'の図'},76));
    options.append(option);
    return option;
  });
  panel.replaceChildren(heading,node('p',prompt));
  if (ending) panel.append(diagram(curriculum,question.char,{highlight:question.stroke,label:question.char+'の'+question.stroke+'画目を太くした図'}));
  panel.append(options,status,explanation);
}

export function renderElementaryStrokeReview(result,byId,curriculum,schoolGrade,openQuestion) {
  const errors=elementaryStrokeErrors(result,byId);
  if (!errors.length) return null;
  const glyphs=strokePracticeGlyphs(curriculum,schoolGrade);
  const endingExamples=strokeEndingExamples(byId.values());
  const section=node('section');
  section.className='kanji-review';
  const heading=node('h2',errors.some(e=>e.target.kind==='ending') ? 'まちがえた筆画の終わり方を練習' : 'まちがえた筆順・画数を練習');
  heading.id='elementary-stroke-review-title';
  section.setAttribute('aria-labelledby',heading.id);
  const list=node('ul');
  list.className='kanji-review-list';
  for (const {target,refs} of errors) {
    const item=node('li');
    item.className='kanji-review-item';
    item.dataset.strokeReviewKey=target.key;
    const ending=target.kind==='ending';
    const label=target.char+'・'+(ending ? target.stroke+'画目の終わり方' : target.kind==='order' ? '筆順' : '画数');
    item.append(node('strong',label));
    item.append(node('p',refs.map(({rowIndex,index,group})=>'問題'+(rowIndex+1)+(group?'の'+(index+1):'')).join('・')));
    const panel=node('div');
    panel.setAttribute('aria-live','polite');
    item.append(button('元の問題を見る',()=>openQuestion(refs[0].id)));
    const paths=curriculum.glyphs[target.char]?.paths;
    if (!paths?.length || (ending?target.stroke>paths.length:paths.length!==target.count)) {
      item.append(node('p','書き順のお手本を表示できません。元の問題で答えを確かめてください。'));
      list.append(item);
      continue;
    }
    item.append(button('同じ字を確かめる',()=>{
      const fact=ending ? target.stroke+'画目の終わりは「'+target.answer+'」です。' : target.kind==='order' ? '太い線は '+target.stroke+'画目です。数字は、書く順番を表します。' :
        '「'+target.char+'」は全部で '+target.count+'画です。線を一画ずつ数えてみよう。';
      panel.replaceChildren(node('h3','「'+target.char+'」のお手本'),node('p',fact),
        diagram(curriculum,target.char,{highlight:target.stroke,animate:true,label:target.char+'の書き順'}));
    }));
    const same=strokePracticeQuestion(target,glyphs,'same');
    if (same) item.append(button('同じ字で別の問題',()=>practice(panel,'同じ字で練習',same,curriculum)));
    let round=0;
    if (strokePracticeQuestion(target,glyphs,'other',0,endingExamples)) item.append(button(ending?'別の字の終わり方を練習':'別の字で練習',()=>{
      practice(panel,'別の字で練習',strokePracticeQuestion(target,glyphs,'other',round++,endingExamples),curriculum);
    }));
    item.append(panel);
    list.append(item);
  }
  section.append(heading,list);
  return section;
}
