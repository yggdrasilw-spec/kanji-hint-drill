export function relationsPractice(gradeId,batches) {
  return batches.flatMap(([kind,rows],set)=>{
    const kanaBank=rows.map(([, , ,reading])=>reading).sort((a,b)=>a.localeCompare(b,'ja'));
    return rows.map(([word,template,answer,reading,explanation],index)=>{
      const [left,after]=template.split('□');
      return {
        id:'k'+gradeId+'-practice-relations-'+(set+1)+'-'+(index+1),
        gradeId,sectionId:'relations',type:'handwriting',boxes:1,practiceOnly:true,
        set:set+1,word,reading,answer,kanaBank,blankWithoutReading:true,
        groupInstruction:kind+'を完成させる漢字を、候補の読みを手がかりに一字書きましょう。',
        before:word+' ― '+left,after,explanation,
      };
    });
  });
}
