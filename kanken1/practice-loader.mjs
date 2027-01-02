import {catalog} from './practice-catalog.mjs?v=idiom-word-choice-1';
import {counterpartPractice,nextFormatQuestion} from './practice-review.mjs';

export function createPracticeLoader({
  importSource=url=>import(url.href),
  fetchIndex=async url=>{
    const response=await fetch(url);
    if (!response.ok) throw Error('Practice index unavailable: '+url.pathname);
    return response.json();
  },
}={}) {
  const requests=new Map();
  const retries=new Map();
  const loaded=new Map();
  const sets=new Map(Object.entries(catalog.sets).map(([section,rows])=>[
    section,new Map(rows.map(([set,count,sources])=>[set,{count,sources}])),
  ]));
  function request(path,load) {
    if (!requests.has(path)) {
      const url=new URL(path,import.meta.url);
      url.searchParams.set('v',catalog.version);
      if (retries.has(path)) url.searchParams.set('retry',String(retries.get(path)));
      const pending=Promise.resolve().then(()=>load(url)).catch(error=>{
        requests.delete(path);
        retries.set(path,(retries.get(path) || 0)+1);
        throw error;
      });
      requests.set(path,pending);
    }
    return requests.get(path);
  }
  function loadSource(source) {
    const [path,name]=catalog.sources[source];
    return request(path,async url=>{
      const questions=(await importSource(url))[name];
      if (!Array.isArray(questions)) throw Error('Practice module unavailable: '+path);
      for (const question of questions) loaded.set(question.id,question);
      return questions;
    });
  }
  const index=path=>request(path,fetchIndex);
  const reviews=new Map();
  async function reviewIndex(section) {
    const path='./practice-index/'+section+'.json';
    const [formats,rows]=await index(path);
    if (!reviews.has(section)) {
      const locations=new Map();
      const questions=rows.map(([source,id,format,promptKey,passageId,word,parts,group])=>{
        locations.set(id,source);
        const expand=([type,answer,reading,target,practiceWord,idiomWord,lexicalPair])=>
          ({type,answer,reading,target,practiceWord,idiomWord,lexicalPair});
        return {id,sectionId:section,formatKey:formats[format],promptKey,
          passageId:passageId || undefined,word:word || undefined,
          ...(group ? {items:parts.map(expand)} : expand(parts))};
      });
      reviews.set(section,{questions,locations});
    }
    return reviews.get(section);
  }
  const eligible=q=>!q.retired && !q.examLegacy && !q.examOnly;

  return {
    sets:section=>[...(sets.get(section)?.keys() || [])],
    count:(section,set)=>sets.get(section)?.get(set)?.count || 0,
    total:section=>[...(sets.get(section)?.values() || [])].reduce((sum,set)=>sum+set.count,0),
    async selection(section,set) {
      const record=sets.get(section)?.get(set);
      if (!record) return [];
      const chunks=await Promise.all(record.sources.map(loadSource));
      return chunks.flat().filter(q=>q.sectionId===section && q.set===set && eligible(q));
    },
    async records(ids) {
      if (ids.every(id=>loaded.has(id))) return ids.map(id=>loaded.get(id));
      const locations=await index('./practice-index/ids.json');
      await Promise.all([...new Set(ids.filter(id=>!loaded.has(id)).map(id=>locations[id]?.[0]))]
        .filter(source=>source!==undefined).map(loadSource));
      return ids.map(id=>loaded.get(id)).filter(Boolean);
    },
    async weakEntries(weak) {
      const locations=await index('./practice-index/ids.json');
      return Object.keys(weak).filter(id=>weak[id]>0 && locations[id]?.[2])
        .sort((a,b)=>weak[b]-weak[a] || locations[a][1]-locations[b][1]);
    },
    async followup(question,recent=[]) {
      const {questions,locations}=await reviewIndex(question.sectionId);
      const candidate=nextFormatQuestion(question,questions,recent);
      if (!candidate) return undefined;
      await loadSource(locations.get(candidate.id));
      return loaded.get(candidate.id);
    },
    async counterpart(target) {
      const {questions,locations}=await reviewIndex(target.sectionId);
      const candidate=counterpartPractice(target,questions);
      if (!candidate) return undefined;
      await loadSource(locations.get(candidate.id));
      return loaded.get(candidate.id);
    },
  };
}
