const safeId = /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/u;
const safeUnit = /^g[1-6]-[0-9]{2}$/u;
const modes = new Set(['practice','unseen','retry','supplement']);
const stages = new Set(['entry','question','hint','explanation','results','paused']);
const hints = new Set(['none','cue','shown']);
const grading = new Set(['ready','checking','pending','confirmed']);
const position = value => Number.isInteger(value) && value>0 && value<10000;

export function problemToken(id) {
  if (typeof id!=='string' || !id.length || id.length>96) return undefined;
  if (id.length<=96 && safeId.test(id)) return id;
  const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(id)))
    .replace(/\+/gu,'-').replace(/\//gu,'_').replace(/=+$/gu,'');
  return encoded.length<=92 ? 'utf:'+encoded : undefined;
}

export function problemFromToken(token) {
  if (typeof token!=='string' || token.length>96) return undefined;
  if (safeId.test(token)) return token;
  if (!/^utf:[A-Za-z0-9_-]{1,92}$/u.test(token)) return undefined;
  try {
    const value = new TextDecoder('utf-8',{fatal:true}).decode(
      Uint8Array.from(atob(token.slice(4).replace(/-/gu,'+').replace(/_/gu,'/')),char=>char.charCodeAt(0)));
    return problemToken(value)===token ? value : undefined;
  } catch { return undefined; }
}

export function kankenTeacherContext({grade,unit,section,problem,question,part,mode,stage,hint,grading:status}) {
  if (!Number.isInteger(grade) || grade<5 || grade>10) return null;
  const context = {surface:'kanken-'+grade,state:stages.has(stage)?stage:'entry'};
  if (safeUnit.test(unit || '')) context.unit = unit;
  if (typeof section==='string' && section.length<=64 && safeId.test(section)) context.concept = section;
  const id = problemToken(problem);
  if (id) context.problem = id;
  if (position(question)) context.step = 'q-'+question+(position(part)?'/part-'+part:'');
  if (modes.has(mode)) context.detail = mode+'/'+(hints.has(hint)?hint:'none')+'/'+(grading.has(status)?status:'ready');
  return context;
}

export function kankenReviewReference(params,{hasUnit,hasSection,hasProblem}) {
  const unit = params.get('review-unit'), concept = params.get('review-section');
  const problem = problemFromToken(params.get('review-problem')), step = params.get('review-step');
  const reference = {};
  if (safeUnit.test(unit || '') && hasUnit(unit)) reference.unit = unit;
  if (concept && concept.length<=64 && safeId.test(concept) && hasSection(concept)) reference.concept = concept;
  if (problem && hasProblem(problem)) reference.problem = problem;
  if (/^q-[1-9][0-9]{0,3}(?:\/part-[1-9][0-9]{0,3})?$/u.test(step || '')) reference.step = step;
  return reference;
}
