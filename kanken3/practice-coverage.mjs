import {buildPractice} from './practice-expansion.mjs';
import {coverageA} from './practice-coverage-a.mjs';
import {coverageB} from './practice-coverage-b.mjs';
import {coverageC} from './practice-coverage-c.mjs';

function sourceForBatch(source,firstSet) {
  return source.trim().split('\n').flatMap((line,index)=>{
    const [char,...fields] = line.split('|');
    if (fields.length!==8) throw Error('3級網羅練習の列数 '+line);
    const result = index%16===0 ? ['@'+(firstSet+index/16),char] : [char];
    for (const [offset,slot] of [[0,'r'],[4,'w']]) {
      const [word,reading,pronunciation,context] = fields.slice(offset,offset+4);
      if (word==='-') continue;
      const [label,surface] = pronunciation.split(':');
      const [left,right,...extra] = context.split('□');
      if (right===undefined || extra.length) throw Error('3級網羅練習の出題位置 '+line);
      const focus = label==='熟字訓' ? '' : surface ||
        label.replace(/[ァ-ヶ]/gu,char=>String.fromCharCode(char.charCodeAt(0)-96));
      result.push([slot,label,word,reading,focus,left,right].join('|'));
    }
    return result;
  }).join('\n');
}

const alternativeReadings = new Map([['甲板',['こうはん']]]);

export const grade3ReviewReading = [
  ['賢','かしこ','うちの犬は家族の声を聞き分ける','い犬だ。'],
  ['惜','お','集めた本を手放すのが','しくなり、何冊か手元に残した。'],
  ['棄','す','健康に悪い習慣を','て、新しい生活を始めた。'],
  ['免','まぬが','川から離れた倉庫は浸水を','れた。',['まぬか']],
  ['搾','しぼ','料理に使う分だけ、すだちを手で','った。'],
].map(([target,answer,before,after,acceptedReadings],index)=>({
  id:'k3-review-reading-'+(index+1),gradeId:'3',sectionId:'reading',set:22,
  practiceOnly:true,type:'reading-choice',target,answer,before,after,acceptedReadings,requireHiragana:true,
}));

export const grade3PracticeCoverage = [coverageA,coverageB,coverageC]
  .flatMap((source,index)=>buildPractice(sourceForBatch(source,10+4*index),'p3'))
  .map(question=>{
    const acceptedReadings = alternativeReadings.get(question.target);
    return acceptedReadings ? {...question,acceptedReadings} : question;
  });
