const defaults = {vertical:true,left:false,sound:false,color:false,hideTime:false};
export const storageKey = grade => 'kanken-drill-v1-grade' + grade;

export const isPendingMark = mark => mark.manual === undefined &&
  (mark.status === 'review' || mark.status === 'unavailable');

export function createStorage(grade, onError, {trackReviewedProgress = false} = {}) {
  const key = storageKey(grade);
  const fresh = () => ({version:1,settingsVersion:2,settings:{...defaults},history:[],weak:{},attempts:{},saved:null,lastResult:null});
  let state = fresh();
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (value?.version === 1) state = {...state,...value,settings:{...defaults,...value.settings}};
    if (grade === 10 && value?.version === 1 && value.settingsVersion !== 2 &&
        value.settings?.vertical === false && value.settings.kanaMode === 'choice') {
      state.settings.vertical = true;
      state.settings.kanaMode = 'auto';
    }
    state.settingsVersion = 2;
  } catch {
    onError();
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      return true;
    } catch {
      onError();
      return false;
    }
  }
  function finish(result, countProgress = true, {rememberResult = true,resultSlot = "lastResult"} = {}) {
    if (countProgress) {
      if (trackReviewedProgress) result.confirmedProgress = true;
      for (const row of result.rows) {
        const counted = trackReviewedProgress ? row.marks.filter(mark => !isPendingMark(mark)) : row.marks;
        const correct = counted.filter(mark =>
          (trackReviewedProgress ? mark.manual : undefined) ?? (mark.status === 'correct')).length;
        if (counted.length) updateProgress(row.sectionId,counted.length,correct);
        if (row.marks.some(mark => mark.status === 'wrong')) {
          state.weak[row.id] = (state.weak[row.id] || 0) + 1;
        } else if (state.weak[row.id] && row.marks.every(mark => mark.status === 'correct')) {
          state.weak[row.id]--;
        }
      }
    }
    if (result.mock) {
      const record = {id:result.id,date:result.date,score:result.score,sections:result.sections};
      if (Array.isArray(result.kanjiErrors)) {
        record.kanjiReviewVersion = result.kanjiReviewVersion;
        record.kanjiErrors = result.kanjiErrors;
      }
      state.history = [record,...state.history.filter(row => row.id !== record.id)];
      if (state.saved?.id === result.id) state.saved = null;
    }
    if (rememberResult) state[resultSlot] = result;
    save();
  }
  function updateProgress(sectionId,attempted,correct) {
    const old = state.attempts[sectionId] || {attempted:0,correct:0};
    old.attempted += attempted;
    old.correct += correct;
    state.attempts[sectionId] = old;
  }

  function setManualMark(result,sectionId,mark,manual) {
    const before = mark.manual;
    if (manual === undefined) delete mark.manual;
    else mark.manual = manual;
    if (!trackReviewedProgress || !result.confirmedProgress || before === manual) return;
    updateProgress(sectionId,Number(manual !== undefined)-Number(before !== undefined),
      Number(manual === true)-Number(before === true));
  }

  function exportRecords() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kanken-' + grade + '-records.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return {state,save,finish,setManualMark,exportRecords};
}

