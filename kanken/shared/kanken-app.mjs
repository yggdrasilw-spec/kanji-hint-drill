import {radicalHint} from './modules/radical-hint.mjs';
import {normalizeReading} from '../../reading.mjs';
import {gradePart, sharedWordChoices} from './modules/grade-input.mjs?v=all-grade-ink-1';
import {createPracticeSound} from '../../practice-sound.mjs?v=20261220-15';
import {configureShapeData} from '../../shape-rules.mjs';
import {expandDedicatedSections} from './kanken-dedicated-sections.mjs';
import {createRecognizer} from '../../shared/recognizer.mjs';
import {kanjivgView} from '../../shared/kanjivg-view.mjs';
import {judgeWriting} from '../../shared/writing-judge.mjs?v=k10-input-1';
import {fitOverflowInk} from '../../shared/ink-overflow.mjs';
import {examSections, mockQuestions, practiceQuestions, scoreRows, secondsLeft, sharedExamChoices, shuffle} from './kanken-runner.mjs?v=20261220-7';
import {examInkComparison,examInkMark} from './modules/exam-ink.mjs?v=all-grade-ink-1';
import {vocabularyHint} from './kanken-vocabulary-hints.mjs?v=elementary-language-review';
import {kankenReviewReference,kankenTeacherContext} from './kanken-teacher-review.mjs';
import {assessmentMark,assessmentSections,assessmentText} from './kanken-assessment.mjs';
import {legacyExposures,rememberQuestions,reserveUnseen} from './kanken-unseen.mjs?v=elementary-stroke-review';
import {elementaryOnlineSupplement} from '../mock-print-scope.mjs?v=assessment-1';
import {createStorage,isPendingMark} from './kanken-storage.mjs?v=assessment-1';
import {collectKanjiReview, distinctPracticeQuestions, fixedKanjiReviewPractice, kanjiPracticePool, readingReviewPractice, matchesReadingReference, matchesWritingReference, kanjiReviewVersion, radicalSlotMistakes, reviewQuestionFingerprints} from './kanji-review.mjs?v=elementary-completion';
import {hasSamePhraseReview,phraseReviewErrors,phraseReviewFingerprints,phraseReviewLabels,phraseReviewPractice,phraseReviewTarget} from './phrase-review.mjs?v=remaining-review';
import {elementaryFormatCandidates,elementaryFormatErrors,elementaryFormatPractice,elementaryHomophoneNote} from './elementary-format-review.mjs?v=elementary-completion';
import {elementaryGrade9RadicalPractice} from './elementary-grade9-radical-review.mjs';
import {elementaryKanaSpellingPractice} from './elementary-completion-review.mjs';
import {elementaryWordSlotPractice} from './elementary-context-reading-review.mjs';
import {elementaryFormationPractice} from './elementary-word-formation.mjs';
import {elementaryRelationExplanation,elementaryRelationPractice} from './elementary-relation-review.mjs';
import {migrateElementaryRevisions} from './elementary-homophone-revision.mjs?v=elementary-context-reading';
import {renderElementaryStrokeReview} from './elementary-stroke-review-view.mjs?v=elementary-completion';
import {elementaryLanguageCandidates} from './elementary-language-review.mjs?v=elementary-writing-review';
import {renderElementaryLanguageReview} from './elementary-language-review-view.mjs?v=elementary-writing-review';
import {wordReadingFor} from './grade7-word-reading.mjs?v=elementary-word-review-2';
import {renderKanjiReview} from './kanji-review-view.mjs?v=fixed-context-finish';
import {dedicatedUnitPractice, isUnitPracticeQuestion, questionsThrough, unitsFor} from './unit-filter.mjs?v=20261220-12';
import {handwriting, inkCanvas} from './modules/handwriting.mjs?v=all-grade-ink-1';
import {markReading, promptFor} from './modules/reading-choice.mjs?v=all-grade-ink-1';
import {recognizeVerticalKana} from './modules/vertical-kana.mjs?v=20261218-2';
import {addPracticeContent} from './kanken-practice-content.mjs?v=elementary-early-vocabulary';
import {dedicatedPracticePool,expandMockBank} from './kanken-mock-content.mjs?v=20261220-4';
import {expandGradePools,wholeGradeReadingPool} from './kanken-grade-pools.mjs';
import {expandWritingPools,wholeGradeWritingPool} from './kanken-writing-pools.mjs';
import {expandFinalQuestions} from './kanken-final-questions.mjs?v=elementary-completion';

function loadInkLayout() {
  if (document.getElementById('kanken-ink-layout')) return;
  const link = document.createElement('link');
  link.id = 'kanken-ink-layout';
  link.rel = 'stylesheet';
  link.href = new URL('./ink-accessibility.css?v=all-grade-ink-1',import.meta.url);
  document.head.append(link);
}

const $ = id => document.getElementById(id);
function element(tag,text = '',className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, action) {
  const node = element('button',text);
  node.type = 'button';
  node.onclick = action;
  return node;
}
const symbols = {correct:'○',review:'△',wrong:'×',blank:'みかいとう',unavailable:'ようかくにん'};
const partCount = q => (q.items || q.pair)?.length ?? 1;
const reviewRevision = 4;
const isHiragana = text => /^[ぁ-ゖー]+$/u.test(String(text).normalize('NFC').trim());
function radicalClue(q) {
  const hint = radicalHint(q.id) || radicalHint(q.supersedes);
  if (hint) return hint;
  const clue = element('p',q.radical,'shared-radical');
  if (q.radicalName) clue.append(element('span',q.radicalName,'radical-name'));
  return clue;
}
function contextPrompt(q,first) {
  const prompt = element('p','','prompt context-prompt');
  for (const segment of q.context) {
    if (typeof segment === 'string') {
      prompt.append(segment);
    } else {
      const target = element(q.contextKind === 'reading' ? 'u' : 'span',segment.text || '□','context-slot');
      const marker = element('ruby','');
      marker.append(target,element('rt',q.contextKind === 'writing' ? q.items[segment.slot].reading : ''));
      if (q.contextKind === 'reading') target.dataset.readingSlot = segment.slot;
      const value = String(first+segment.slot);
      const number = element('sup',value,value.length === 2 ? 'context-number two-digits' : 'context-number');
      prompt.append(marker,number);
    }
  }
  return prompt;
}
const hasAnswer = value => Array.isArray(value) ? value.some(hasAnswer) :
  value != null && String(value).trim() !== '';
const read = async path => {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw Error('データを よみこめません。');
  return response.json();
};

export function startKanken(bank,curriculum,{unitDedicated = false,prototype,reviewPractice = [],readingSources = [],writingSources = [],languageContexts = ()=>[]} = {}) {
  loadInkLayout();
  if (!prototype) {
    bank = expandWritingPools(expandGradePools(expandMockBank(addPracticeContent(bank,curriculum),curriculum),curriculum),curriculum);
    bank = expandFinalQuestions(bank,curriculum);
  }
  const storage = createStorage(prototype?.storageGrade ?? bank.kankenGrade,() => {
    $('storage-message').textContent = 'この ブラウザーに ほぞん できません。';
    $('storage-message').hidden = false;
  },{trackReviewedProgress:prototype?.trackReviewedProgress});
  const {state} = storage;
  if (!prototype) bank = expandDedicatedSections(bank,curriculum);
  const settings = state.settings;
  if (!settings.kanaMode || (prototype && !['keyboard','handwriting'].includes(settings.kanaMode))) {
    settings.kanaMode = bank.defaultKanaMode || 'auto';
  }
  const sound = createPracticeSound(settings.sound,{kanken:true});
  const elementaryAssessment = !prototype && Number.isInteger(bank.kankenGrade) && bank.kankenGrade>=5 && bank.kankenGrade<=10;
  if (elementaryAssessment && bank.kankenGrade===9) reviewPractice=[...reviewPractice,...elementaryGrade9RadicalPractice(bank,curriculum)];
  const supplementBank = elementaryAssessment ? elementaryOnlineSupplement(String(bank.kankenGrade),bank) : {questions:[],sections:[]};
  const formatPractice=elementaryAssessment ? [...elementaryRelationPractice(bank,curriculum),...elementaryFormationPractice(bank,curriculum),...elementaryWordSlotPractice(bank),...elementaryKanaSpellingPractice(bank)] : [];
  // Review-only exercises are addressable for scoring and history without joining the mock bank.
  const byId = new Map([...bank.questions,...supplementBank.questions,...reviewPractice,...formatPractice].map(q => [q.id,q]));
  const startupQuestionIds = new Set(byId.keys());
  const reviewBanks = new Map();
  function loadReviewBank(path) {
    if (!reviewBanks.has(path)) {
      const pending = fetch(new URL('../../'+path,import.meta.url)).then(response=>{
        if (!response.ok) throw Error('復習問題を読み込めませんでした。');
        return response.json();
      }).then(questions=>new Map(questions.map(q=>[q.id,q]))).catch(error=>{
        reviewBanks.delete(path);
        throw error;
      });
      reviewBanks.set(path,pending);
    }
    return reviewBanks.get(path);
  }
  const membershipPractice = reviewPractice.filter(q=>q.subtype === 'radical-membership');
  const slotPractice = new Map(reviewPractice.filter(q=>q.slotReviewKey).map(q=>[q.slotReviewKey,q]));
  const sections = new Map([...bank.sections,...supplementBank.sections].map(section => [section.id,section]));
  const practiceSections = [...sections.values()];
  const sectionFor = (q,format) => (format ? examSections(bank,format).find(section => section.id === q.sectionId) : null) || sections.get(q.sectionId);
  const fixedPapers = prototype?.papers;
  const resultSlot = fixedPapers ? "lastMockResult" : "lastResult";
  const reviewRoute = new URL(location.href);
  const reviewTicketKey = 'kanken-review-practice-' + bank.kankenGrade;
  const reviewSkills = {reading:'読み',writing:'書き',radical:'部首'};
  let linkedReview = false;

  function returnToMockReview() {
    location.assign(new URL('mock/#kanji-review-result',reviewRoute));
  }

  function launchLinkedPractice(selection) {
    const exclusions = new Map();
    for (const q of [...fixedPapers.values()].flatMap(paper=>paper.questions)) {
      exclusions.set(q.id,selection.phrase ? phraseReviewFingerprints(q) : reviewQuestionFingerprints(q));
    }
    for (const row of result.rows) {
      const q = byId.get(row.id);
      if (q) exclusions.set(q.id,selection.phrase ? phraseReviewFingerprints(q) : reviewQuestionFingerprints(q));
    }
    try {
      sessionStorage.setItem(reviewTicketKey,JSON.stringify({
        resultId:result.id,...selection,exclusions:[...exclusions],
      }));
    } catch {
      $('review-link-status').textContent = '別の問題を開けません。このブラウザーの保存設定を確認してください。';
      return;
    }
    location.assign(new URL('../#kanji-review-practice',reviewRoute));
  }
  const paths = prototype?.paths || (char => curriculum.glyphs[char]?.paths || []);
  function strokeGuide(char, options) {
    const available = paths(char);
    if (available.length || !prototype?.loadPaths) return kanjivgView(available, options);
    const pending = element('span','筆順のお手本を読み込んでいます。');
    pending.role = 'status';
    prototype.loadPaths(char).then(strokes => {
      if (strokes.length) pending.replaceWith(kanjivgView(strokes, options));
      else pending.textContent = '筆順のお手本を表示できません。';
    });
    return pending;
  }
  const questionTotal = bank.sections.reduce((sum,s) => sum + s.mockCount * s.parts,0);
  let recognitionPromise, shapePromise, session, result, busy = false, checked = null;
  const kanaPredictions = new WeakMap();

  function recognition() {
    if (!recognitionPromise) recognitionPromise = createRecognizer().catch(error => {
      recognitionPromise = null;
      throw error;
    });
    return recognitionPromise;
  }

  function readKana(strokes) {
    if (!kanaPredictions.has(strokes)) {
      kanaPredictions.set(strokes,recognition().then(recognize => recognizeVerticalKana(strokes,recognize)).catch(error => {
        kanaPredictions.delete(strokes);
        throw error;
      }));
    }
    return kanaPredictions.get(strokes);
  }

  function kanaMode(q,choices) {
    if (q.subtype === 'kana-spelling-2choice') return 'choice';
    if (session.mock && session.examRevision && q.type === 'reading-choice') {
      return settings.kanaMode === 'keyboard' ? 'keyboard' : 'handwriting';
    }
    if (q.subtype === 'one-kana-fill') return 'choice';
    if (settings.kanaMode === 'auto') return session.mock ? 'handwriting' : choices?.length ? 'choice' : 'keyboard';
    return settings.kanaMode === 'choice' && !choices?.length ? 'keyboard' : settings.kanaMode;
  }

  async function shapeReady() {
    if (!shapePromise) {
      shapePromise = Promise.all([read('../../data/shape-components.json'),read('../../data/shape-rules.json')])
        .then(([components,rules]) => configureShapeData(components,rules)).catch(error => {
          shapePromise = null;
          throw error;
        });
    }
    await shapePromise;
  }

  function show(id) {
    if (id === 'home') sound.stop();
    for (const page of ['home','play','result']) $(page).hidden = page !== id;
    if (id !== 'play') window.scrollTo(0,0);
  }

  function settingsChanged() {
    document.body.dataset.vertical = settings.vertical;
    document.body.dataset.left = settings.left;
    sound.setEnabled(settings.sound);
    storage.save();
    if (!$('play').hidden && !busy && !checked) renderQuestion(false);
  }

  function formatBar(title,points,possible) {
    const label = element('label',title + '  ' + (possible ? points + '/' + possible : '—'));
    const meter = document.createElement('meter');
    meter.max = possible || 1;
    meter.value = points;
    label.append(meter);
    return label;
  }

  const unitPracticeSections = new Set(['reading','sentence-writing','sec1-reading','sec7-sentence-write']);
  const startPractice = $('start-practice');
  const startLabel = startPractice.textContent;
  const lazyBank = prototype?.lazyPractice;
  const lazyNotice = lazyBank && element('p');
  const lazyControls = lazyBank && new WeakMap();
  let lazyAction = 0;
  if (lazyNotice) {
    lazyNotice.id = 'practice-load-status';
    lazyNotice.role = 'status';
    lazyNotice.hidden = true;
    startPractice.after(lazyNotice);
  }
  function showPracticeLoad(text) {
    lazyNotice.textContent = text;
    lazyNotice.hidden = !text;
  }
  async function withPracticeLoad(control,label,load,open) {
    const action = ++lazyAction;
    lazyControls.set(control,action);
    control.disabled = true;
    showPracticeLoad(label+'を読み込んでいます。');
    try {
      const questions = await load();
      if (action !== lazyAction || $('home').hidden) return;
      if (!questions.length) {
        showPracticeLoad(label+'に該当する問題がありません。');
        return;
      }
      for (const question of questions) byId.set(question.id,question);
      showPracticeLoad('');
      open(questions);
    } catch {
      if (action === lazyAction && !$('home').hidden) {
        showPracticeLoad(label+'を読み込めませんでした。同じボタンで再試行できます。');
      }
    } finally {
      if (lazyControls.get(control)===action) {
        control.disabled = control === startPractice && !practiceSelection().count;
      }
    }
  }
  const fullRange = element('button','ぜんぶの たんげんを えらぶ');
  fullRange.type = 'button';
  fullRange.hidden = true;
  startPractice.after(fullRange);
  fullRange.onclick = () => {
    $('unit').value = '';
    refreshPool();
    $('unit').focus();
  };

  function practiceSelection() {
    const section = $('section').value;
    const unitId = $('unit').value;
    const requested = $('count').value === 'all' ? Infinity : Number($('count').value);
    if (lazyBank) return {count:lazyBank.count(section,Number(unitId))};
    const pool = bank.questions.filter(q => q.sectionId === section && !q.retired && !q.examLegacy && !q.examOnly);
    if (prototype) {
      const batch = unitId.startsWith('batch-') ?
        prototype.practiceBatches?.[section]?.[Number(unitId.slice(6))-1] : undefined;
      const questions = pool.filter(q => batch ? batch.includes(q.set) : q.set === Number(unitId));
      const count = prototype.countPracticeParts ? questions.reduce((sum,q)=>sum+partCount(q),0) : questions.length;
      return {questions,count};
    }
    if (unitDedicated && unitId && unitPracticeSections.has(section)) {
      const {current,review} = dedicatedUnitPractice(pool,curriculum,bank.schoolGrade,unitId);
      const count = current.length + review.length;
      const size = Math.min(count,requested);
      return {unitId,requested,count,size,current,review};
    }
    const ordinary = pool.filter(q => !isUnitPracticeQuestion(q) || q.wholeGradeReading || q.wholeGradeWriting);
    const readingPool = wholeGradeReadingPool(dedicatedPracticePool(ordinary),unitId);
    const questions = questionsThrough(wholeGradeWritingPool(readingPool,unitId),curriculum,bank.schoolGrade,unitId);
    return {unitId,requested,questions,count:questions.reduce((sum,q) => sum + partCount(q),0)};
  }

  function refreshPool() {
    if (prototype) {
      const select = $('unit');
      const previous = select.value;
      const section = $('section').value;
      const sets = lazyBank ? lazyBank.sets(section) : [...new Set(bank.questions.filter(q => q.sectionId === section).map(q => q.set))];
      const batches = prototype.practiceBatches?.[section] || [];
      select.replaceChildren(...sets.map(set => new Option(prototype.practiceSetLabel?.(set,section) ?? 'セット '+set,set)),
        ...batches.map((_,i)=>new Option('本番量セット '+(i+1),'batch-'+(i+1))));
      if ([...select.options].some(option=>option.value===previous)) select.value = previous;
      select.closest('label').hidden = select.options.length < 2;
      if (lazyBank) {
        lazyAction++;
        showPracticeLoad('');
      }
      const {count} = practiceSelection();
      startPractice.disabled = count === 0;
      $('available').textContent = count+(prototype.countPracticeParts?'小問':'問');
      return;
    }
    const {count,size,requested,current} = practiceSelection();
    startPractice.disabled = count === 0;
    startPractice.textContent = startLabel;
    fullRange.hidden = true;
    if (!current) {
      $('available').textContent = count ? count + 'もん あります。' : 'この たんげんには もんだいが ありません。';
      return;
    }
    if (count === 0) {
      $('available').textContent = 'この たんげんまでの ' + bank.kankenGrade + 'きゅうの もんだいは 0もんです。たんげんを えらびなおせます。';
      fullRange.hidden = false;
      return;
    }
    const newCount = Math.min(size,current.length);
    const reviewCount = size - newCount;
    const details = newCount === 0 ? 'まえの たんげんまでに 習った漢字の ふくしゅうです。' :
      'この たんげんの 新しい漢字 ' + newCount + 'もん' +
      (reviewCount ? '、まえの たんげんの ふくしゅう ' + reviewCount + 'もん。' : '。');
    const countText = 'この たんげんまでの ' + bank.kankenGrade + 'きゅうの もんだいは ' + count + 'もん。';
    const short = Number.isFinite(requested) && size < requested;
    $('available').textContent = countText +
      (short ? ' 用意できた ' + size + 'もんで はじめます。' : '') + ' ' + details;
    startPractice.textContent = size + 'もんで はじめる';
  }

  const assessmentStatus = element('p');
  assessmentStatus.id = 'assessment-status';
  assessmentStatus.setAttribute('role','status');
  const modeLabels = {practice:'通常練習',unseen:'未見本番模試',retry:'模試・再挑戦',supplement:'補足分野テスト'};
  let exposureUnavailable = false;
  function remember(items) {
    if (!elementaryAssessment || exposureUnavailable) return;
    try { rememberQuestions(localStorage,items); }
    catch {
      exposureUnavailable = true;
      assessmentStatus.textContent = '出題履歴を保存できません。この画面では未見本番模試を開始できません。';
    }
  }

  function renderAssessmentProgress() {
    const records = state.assessmentsV1 || {};
    const sectionsByMode = mode => mode==='supplement' ? supplementBank.sections :
      mode==='practice' ? practiceSections : bank.sections.filter(s=>s.mockCount || s.id==='stroke-ending');
    const blocks = Object.keys(modeLabels).filter(mode=>mode!=='supplement'||supplementBank.sections.length).map(mode=>{
      const details = element('details');
      details.append(element('summary',modeLabels[mode]+'の記録'));
      const rows = element('ul');
      rows.append(...sectionsByMode(mode).map(section=>
        element('li',section.title+' '+assessmentText(records[mode]?.[section.id]))));
      details.append(rows);
      return details;
    });
    $('accuracy').replaceChildren(...blocks);
  }

  function savedTest() {
    const saved = state.saved;
    return saved?.ids?.length && saved.ids.every(id => byId.has(id)) ? saved : null;
  }

  function home() {
    reviewOrigin = null;
    elementaryReviewSlot = null;
    linkedReview = false;
    show('home');
    refreshPool();
    const saved = savedTest();
    $('resume-mock').hidden = $('discard-mock').hidden = !saved;
    $('start-mock').hidden = !!saved;
    if (elementaryAssessment) {
      unseenStart.hidden = !!saved;
      supplementalStart.hidden = !!saved || !supplementBank.questions.length;
      const label = modeLabels[saved?.assessmentMode];
      $('resume-mock').textContent = label ? label+'のつづきから' : 'もぎテストの つづきから';
    }
    if ($('mock-format-label')) $('mock-format-label').hidden = !!saved || (!fixedPapers && bank.kankenGrade !== 9);
    if (fixedPapers) {
      const paper = fixedPapers.get(saved?.format);
      if (paper) {
        $('mock-format').value = paper.id;
        $('resume-mock').textContent = paper.label+'のつづきから';
      }
    }
    $('last-result').hidden = lazyBank ? !state[resultSlot]?.rows?.length :
      !state[resultSlot]?.rows?.every(row => byId.has(row.id));
    const best = state.history.reduce((max,row) => Math.max(max,row.score),0);
    const passes = Number.isFinite(bank.passScore) ? state.history.filter(row => row.score >= bank.passScore).length : null;
    $('summary').textContent = state.history.length ? 'さいこう ' + best + '/' + bank.maxScore + 'てん' + (passes === null ? '' : ' ・ ごうかくの めやすに ' + passes + 'かい とうたつ') :
      prototype && !fixedPapers ? '練習を終えると、分野ごとの記録が残ります。' : 'もぎテストを おえると、ここに てんすうが のこるよ。';
    if (prototype?.practiceReview && !fixedPapers) {
      $('summary').textContent = '分野ごとの練習記録です。試作短縮模試の結果は模試ページで確認できます。';
    }
    if (elementaryAssessment) {
      const unseen = state.history.filter(row=>row.assessmentMode==='unseen' && row.pending===0);
      const bestUnseen = unseen.length ? Math.max(...unseen.map(row=>row.score))+' / '+bank.maxScore+'点' : '確定結果なし';
      $('summary').textContent = '合格の目安 '+bank.passScore+' / '+bank.maxScore+'点。未見本番模試の最高点 '+bestUnseen+'。';
      renderAssessmentProgress();
    } else $('accuracy').replaceChildren(...bank.sections.map(s => {
      const row = state.attempts[s.id];
      return formatBar(s.title,row?.correct || 0,row?.attempted || 0);
    }));
    const weakCount = lazyBank ? Object.keys(state.weak).filter(id=>id.startsWith('k1-practice-') && state.weak[id]>0).length : weakPool().length;
    $('start-weak').disabled = !weakCount;
    $('weak-description').textContent = weakCount ? weakCount + 'つの もんだいを ふりかえろう。' :
      'まちがえた もんだいを、あとで ここから れんしゅう できるよ。';
  }

  function weakPool() {
    return [...byId.values()].filter(q => state.weak[q.id] > 0 && !q.retired && !q.examLegacy)
      .sort((a,b) => state.weak[b.id] - state.weak[a.id]);
  }

  function persistTest() {
    if (session.mock) {
      state.saved = session;
      storage.save();
    }
  }

  let reviewOrigin = null;
  let elementaryReviewSlot = null;
  let languageCandidates;
  const meaningPanel = elementaryAssessment ? element('div') : null;
  if (meaningPanel) $('feedback').before(meaningPanel);
  let meaningViewedFor;

  function renderVocabularyHint(q) {
    if (!meaningPanel) return;
    meaningPanel.replaceChildren();
    const hint = session.mock ? null : vocabularyHint(q);
    if (!hint) return;
    const definition = element('div');
    definition.id = 'practice-word-meaning';
    definition.hidden = true;
    const control = button('ことばの意味',() => {
      const open = definition.hidden;
      if (open && !checked) meaningViewedFor = q.id;
      definition.hidden = !open;
      if (open && !definition.hasChildNodes()) {
        definition.append(element('p',hint.definition));
        if (hint.image) {
          const image = element('img');
          image.alt = hint.image.alt;
          image.width = 160;
          image.height = 160;
          image.referrerPolicy = 'no-referrer';
          image.addEventListener('error',() => image.remove(),{once:true});
          image.src = hint.image.url;
          definition.append(image);
        }
      }
      control.setAttribute('aria-expanded',String(open));
    });
    control.setAttribute('aria-controls',definition.id);
    control.setAttribute('aria-expanded','false');
    meaningPanel.append(control,definition);
  }

  let teacherProblem = null, teacherPart, teacherPosition;
  const teacherEnabled = elementaryAssessment && Boolean(document.querySelector('[data-edu-teacher-review]'));
  function teacherFocus(q,position,part) {
    if (!teacherEnabled) return;
    teacherProblem = q;
    teacherPosition = position;
    teacherPart = part;
  }
  if (teacherEnabled) window.eduTeacherContext = () => {
    const home = !$('home').hidden;
    const play = !$('play').hidden;
    const review = !$('result').hidden;
    const q = play || review ? teacherProblem : null;
    const row = play ? checked : q && result?.rows.find(item=>item.id===q.id);
    const sessionMode = play ? session?.assessmentMode || (session?.mock ? 'retry' : 'practice') :
      review ? result?.assessmentMode || (result?.mock ? 'retry' : 'practice') : 'practice';
    const hint = row?.revealed ? 'shown' : row?.assisted || (play && !session?.mock &&
      (meaningViewedFor === q?.id && Boolean(q) || (q?.items || q?.pair || (q ? [q] : [])).some(part=>part.practiceCue && part.cue))) ? 'cue' : 'none';
    const stage = home ? 'entry' : review ? 'results' : !play ? 'entry' :
      hint!=='none' ? 'hint' : row ? 'explanation' : session?.mock && session.deadline===null ? 'paused' : 'question';
    const grading = busy ? 'checking' : row?.marks.some(isPendingMark) ? 'pending' : row ? 'confirmed' : 'ready';
    return kankenTeacherContext({grade:bank.kankenGrade,unit:home ? $('unit').value : play ? session?.unitId : result?.unitId,
      section:q?.sectionId || (home ? $('section').value : undefined),problem:q?.id,
      question:q ? teacherPosition : undefined,part:q ? teacherPart : undefined,mode:sessionMode,stage,hint,grading});
  };

  const kanjiPanel = element('div');
  const resultHome = $('result-home');
  const resultHomeLabel = resultHome.textContent;
  $('result-bars').parentElement.after(kanjiPanel);

  function begin(items,mock = false,format,fromReview = null,assessmentMode,unitId) {
    if (!items.length) return;
    reviewOrigin = fromReview;
    meaningViewedFor = undefined;
    const duration = bank.timeLimitMinutes * 60000;
    session = {id:crypto.randomUUID(),mock,ids:items.map(q => q.id),index:0,answers:{},rows:{},
      remaining:duration,deadline:mock ? Date.now() + duration : null,choices:{},kanaInk:{},reviewedBank:true,reviewRevision,
      format,examRevision:2};
    if (elementaryAssessment) {
      session.assessmentMode = assessmentMode || (mock ? 'retry' : 'practice');
      if (unitId) session.unitId = unitId;
    }
    session.choices = mockChoices(items,mock);
    openSession();
  }

  function mockChoices(items,mock) {
    const choices = {};
    const optionBanks = new Map();
    const shared = mock && !fixedPapers ? sharedExamChoices(items,bank) : new Map();
    for (const q of items) {
      const parts = q.items || q.pair || [q];
      if (q.examGroup && !optionBanks.has(q.examGroup)) optionBanks.set(q.examGroup,shuffle(q.firstChoices || q.choices));
      const commonChoices = q.sameChoices ? shuffle(parts[0].choices) : optionBanks.get(q.examGroup);
      choices[q.id] = parts.map((part,index) => part.type === 'compound-build' ?
        (commonChoices ? [commonChoices,commonChoices] : [shuffle(part.firstChoices),shuffle(part.secondChoices)]) :
        part.choices ? shared.get(q.id)?.[index] || commonChoices || shuffle(part.choices) : null);
    }
    return choices;
  }

  function openSession() {
    checked = null;
    busy = false;
    session.kanaInk ??= {};
    const previousAssessmentMode=session.assessmentMode;
    let revisedAnswer = session.mock && elementaryAssessment && migrateElementaryRevisions(session,byId);
    if (session.mock && fixedPapers) {
      const currentIds = new Set(fixedPapers.get(session.format)?.questions.map(q=>q.id));
      session.ids = session.ids.map(id=>{
        const replacementId = byId.get(id)?.supersededBy;
        if (!currentIds.has(replacementId)) return id;
        const replacement = byId.get(replacementId);
        session.choices[replacementId] = (replacement.items || replacement.pair || [replacement])
          .map(part=>part.choices ? shuffle(part.choices) : null);
        delete session.choices[id];
        delete session.kanaInk[id];
        delete session.answers[id];
        delete session.rows[id];
        revisedAnswer = true;
        return replacementId;
      });
    }
    if (session.assessmentMode==='unseen' && session.ids.some(id=>{
      const q = byId.get(id);
      return q.retired || q.reviewRevision > (session.reviewRevision || 0);
    })) session.assessmentMode = 'retry';
    if (session.mock && session.ids.some(id => byId.get(id).retired)) {
      const selected = new Set(session.ids);
      session.ids = session.ids.map(id => {
        const previous = byId.get(id);
        if (!previous.retired) return id;
        const replacement = bank.questions.find(q => q.sectionId === previous.sectionId &&
          q.sampleGroup === previous.sampleGroup &&
          !q.retired && !q.practiceOnly && !q.examLegacy && !selected.has(q.id));
        if (!replacement) return id;
        selected.add(replacement.id);
        session.choices[replacement.id] = (replacement.items || [replacement]).map(part => part.choices ? shuffle(part.choices) : null);
        delete session.kanaInk[id];
        delete session.answers[id];
        delete session.rows[id];
        revisedAnswer = true;
        return replacement.id;
      });
    }
    if (!session.reviewedBank || (session.reviewRevision || 0) < reviewRevision) {
      for (const id of session.ids) {
        const q = byId.get(id);
        const wasRevised = !session.reviewedBank && q.revised;
        if (!wasRevised && !(q.reviewRevision > (session.reviewRevision || 0))) continue;
        session.choices[id] = (q.items || q.pair || [q]).map(part => part.choices ? shuffle(part.choices) : null);
        revisedAnswer ||= hasAnswer(session.answers[id]);
        delete session.kanaInk[id];
        delete session.answers[id];
        delete session.rows[id];
      }
      session.reviewedBank = true;
      session.reviewRevision = reviewRevision;
    }
    if (session.mock && session.assessmentMode!=='unseen') remember(session.ids.map(id=>byId.get(id)));
    if (!session.mock) sound.unlock();
    if (session.ids.some(id => {
      const q = byId.get(id);
      return (q.items || [q]).some(part => ['handwriting','correction'].includes(part.type));
    })) {
      recognition().catch(() => {});
      if (!prototype) shapeReady().catch(() => {});
    }
    show('play');
    persistTest();
    renderQuestion();
    if (revisedAnswer) {
      const movedToRetry=previousAssessmentMode==='unseen' && session.assessmentMode==='retry';
      $('play-status').textContent='問題を修正したため、一部の問題はもう一度答えてください。'+
        (movedToRetry?'この模試は再挑戦として続けます。':'');
    }
    tick();
  }

  function answerTo(q,value) {
    session.answers[q.id] = value;
    persistTest();
    if (!session.mock) $('check').disabled = !answered(q.id);
  }

  function answered(id) {
    return hasAnswer(session.answers[id]) || Boolean(session.kanaInk[id]?.some(strokes => strokes?.length));
  }

  function numberAt(index) {
    const q = byId.get(session.ids[index]);
    const positions = session.ids.slice(0,index).map(id => byId.get(id))
      .filter(item => item.sectionId === q.sectionId);
    if (session.mock && q.examOnly && q.sectionId === 'stroke-pair' && partCount(q) === 2) {
      const first = positions.length + 1;
      return {first,last:first + sectionFor(q).mockCount};
    }
    const first = positions.reduce((sum,item) => sum + partCount(item),1);
    return {first,last:first + partCount(q) - 1};
  }

  function renderQuestion(focus = true) {
    const q = byId.get(session.ids[session.index]);
    if (!session.mock) remember([q]);
    teacherFocus(q,session.index+1,partCount(q)===1 ? 1 : undefined);
    const section = sectionFor(q,session.format);
    const {first,last} = numberAt(session.index);
    const count = session.ids.map(id => byId.get(id)).filter(item => item.sectionId === q.sectionId)
      .reduce((sum,item) => sum + partCount(item),0);
    const answer = session.answers[q.id];
    renderVocabularyHint(q);
    $('play-title').textContent = 'だいもん ' + section.sectionNo + '　' + section.title;
    $('progress').textContent = (last > first ? first + (partCount(q) > 2 ? '〜' : '・') + last : first) + ' / ' + count + 'もん';
    const paper = fixedPapers?.get(session.format);
    if (paper) $('progress').append('（'+paper.label+'）');
    if (session.assessmentMode && session.mock) $('play-title').textContent = modeLabels[session.assessmentMode]+'　'+$('play-title').textContent;
    $('progress-bar').max = session.ids.length;
    $('progress-bar').value = session.index + 1;
    const instruction = (!session.mock || session.examRevision < 2) && ['antonym','relations'].includes(q.sectionId) ?
      '示された読みに合う漢字を一字書きましょう。' : section.instruction;
    $('instruction').textContent = (prototype && q.instruction) || q.groupInstruction || (q.subtype === 'total-strokes' ? 'ぜんぶで なんかく あるかな？' : instruction);
    if (linkedReview && q.sectionId === 'relations' && !q.relationSource) {
      const relation = phraseReviewLabels(phraseReviewTarget(q)).family;
      $('instruction').textContent = relation+'になるように、読みを手がかりに漢字を書きましょう。';
    }
    if (prototype && !session.mock && (q.items || [q]).some(part => part.kanaTail)) {
      $('instruction').textContent = '読みを漢字と送り仮名に直しましょう。';
    }
    $('question').inert = false;
    $('question').dataset.question = q.id;
    if (fixedPapers) $('question').dataset.section = q.sectionId;
    $('question').classList.toggle('radical-pair-question',Boolean(q.radical));
    const stepReading = session.mock && bank.kankenGrade === 10 && q.contextKind === 'reading' && q.context && q.items?.length > 1 &&
      q.items.every(part => part.type === 'reading-choice');
    $('question').classList.toggle('grade10-step-reading',Boolean(stepReading));
    $('question').classList.toggle('context-question',Boolean(q.context));
    $('question').classList.toggle('exam-group-question',Boolean(q.sharedReading || q.groupInstruction));
    $('question').style.setProperty('--answer-columns',String(partCount(q)));
    $('question').replaceChildren();
    if (q.radical) {
      const clue = radicalClue(q);
      clue.id = 'shared-radical';
      $('question').append(clue);
    }
    if (q.sharedReading) $('question').append(element('p',q.sharedReading,'shared-exam-clue'));
    if (q.groupLabel) $('question').append(element('p',q.groupLabel,'shared-exam-clue'));
    if (q.kanaBank) $('question').append(element('p',q.kanaBank.join('　・　'),'shared-exam-clue'));
    const sharedKana = session.mock && session.examRevision >= 2 &&
      (q.sectionId === 'relations' || (q.sectionId === 'antonym' && bank.kankenGrade === 7));
    if (sharedKana) {
      const readings = q.sharedKanaBank || session.ids.map(id => byId.get(id))
        .filter(item => item.sectionId === q.sectionId && item.sampleGroup === q.sampleGroup)
        .map(item => item.reading).sort((a,b) => a.localeCompare(b,'ja'));
      $('question').append(element('p',readings.join('　・　'),'shared-exam-clue'));
    }
    if (q.context) {
      const clue = element('div','','exam-context');
      if (q.contextKind === 'kana') clue.append(element('p',q.word,'prompt'));
      clue.append(contextPrompt(q,first));
      $('question').append(clue);
    }
    $('feedback').replaceChildren();
    const playActions = $('next').parentElement;
    playActions.querySelector('.grade10-step-nav')?.remove();
    $('play-status').textContent = '';
    $('timer-controls').hidden = !session.mock;
    $('submit').hidden = !session.mock;
    $('previous').hidden = !session.mock || stepReading;
    $('previous').disabled = session.index === 0;
    $('check').hidden = session.mock;
    $('reveal').hidden = session.mock;
    $('check').disabled = !answered(q.id);
    $('next').hidden = !session.mock || stepReading;
    $('next').disabled = session.mock && session.index === session.ids.length - 1;
    $('next').textContent = 'つぎへ';
    const pair = q.items || q.pair;
    const values = pair ? [...(answer || [])] : [answer];
    if (session.mock && (q.sharedReading || (q.sectionId === 'compound' && q.examOnly && q.sameChoices))) {
      $('question').append(sharedWordChoices(q,session.choices[q.id][0],values,value => answerTo(q,value),first));
      if (focus) $('play-title').focus({preventScroll:true});
      return;
    }
    let verticalInk = false;
    const readingGroups = [];
    for (const [index,part] of (pair || [q]).entries()) {
      const group = element('div','',pair ? 'problem-part problem-pair' : 'problem-part');
      if (q.radical) {
        group.setAttribute('role','group');
        group.setAttribute('aria-label',(first + index) + '問目');
        group.setAttribute('aria-describedby','shared-radical');
      }
      const choices = session.choices[q.id][index];
      const mode = kanaMode(part.type ? part : q,choices);
      if (q.context) {
        group.append(element('p',String(first+index),'answer-slot-number'));
        group.setAttribute('role','group');
        group.setAttribute('aria-label',(first+index)+'問目');
      }
      verticalInk ||= (q.type === 'reading-choice' || part.type === 'reading-choice') && mode === 'handwriting';
      const saveDraft = strokes => {
        session.kanaInk[q.id] ??= [];
        session.kanaInk[q.id][index] = strokes;
        persistTest();
      };
      const underlineReading = session.mock && session.examRevision >= 2 &&
        (fixedPapers ? (['sentence-writing','okurigana','four-kanji'].includes(q.sectionId) ||
          (q.sectionId === 'homophone' && part.type === 'handwriting')) && Boolean(part.reading) :
          bank.kankenGrade <= 7 && ['sentence-writing','homophone','three-kanji','four-kanji'].includes(q.sectionId));
      const display = {...part,hidePrompt:Boolean(q.context),blankWithoutReading:sharedKana || part.blankWithoutReading,underlineReading};
      if (teacherEnabled && !stepReading) {
        const record = () => teacherFocus(q,session.index+1,index+1);
        group.addEventListener('focusin',record);
        group.addEventListener('pointerdown',record);
      }
      group.append(gradePart(display,choices,values[index],value => {
        values[index] = value;
        answerTo(q,pair ? values.slice() : value);
      },{bank,paths,session,settings,mode,readKana,draft:session.kanaInk[q.id]?.[index],saveDraft}));
      if (stepReading) readingGroups.push(group);
      else $('question').append(group);
    }
    if (stepReading) {
      const panel = element('div','','grade10-step-panel');
      const nav = element('div','','grade10-step-nav');
      const position = element('span');
      position.setAttribute('aria-live','polite');
      const markers = [...$('question').querySelectorAll('[data-reading-slot]')];
      let active = 0;
      const previous = button('まえの ことば',() => show(active - 1,previous));
      const following = button('つぎの ことば',() => {
        if (active === readingGroups.length - 1) next(1);
        else show(active + 1,following);
      });
      following.classList.add('primary');
      function show(index, control) {
        if (index < 0 || index >= readingGroups.length) return;
        active = index;
        teacherFocus(q,session.index+1,index+1);
        for (const [i,group] of readingGroups.entries()) group.hidden = i !== active;
        for (const marker of markers) {
          const current = Number(marker.dataset.readingSlot) === active;
          if (current) marker.setAttribute('aria-current','true');
          else marker.removeAttribute('aria-current');
        }
        position.textContent = (active + 1) + ' / ' + readingGroups.length;
        previous.disabled = active === 0;
        const lastWord = active === readingGroups.length - 1;
        following.textContent = lastWord ? 'つぎの もんだい' : 'つぎの ことば';
        following.disabled = lastWord && session.index === session.ids.length - 1;
        if (control?.disabled) (following.disabled ? position : following).focus({preventScroll:true});
      }
      position.tabIndex = -1;
      nav.setAttribute('role','group');
      nav.setAttribute('aria-label','文の ことばを すすむ');
      nav.append(previous,position,following);
      playActions.prepend(nav);
      panel.append(...readingGroups);
      $('question').append(panel);
      let firstBlank = readingGroups.findIndex((_,i) => !hasAnswer(values[i]) && !session.kanaInk[q.id]?.[i]?.length);
      show(firstBlank < 0 ? 0 : firstBlank);
    }
    prototype?.formatPrompt?.($('question'));
    if (verticalInk) $('instruction').textContent += bank.kankenGrade < 10 ? ' 右のれつから、上から下へ かきます。' : ' 上から下へ かこう。';
    if (focus) $('play-title').focus({preventScroll:true});
  }

  async function evaluatePart(part,value) {
    if (!hasAnswer(value)) return {status:'blank'};
    if (part.type === 'compound-build') return markReading(part,value?.join(''));
    if (part.type === 'exam-ink') return examInkMark(part,value,paths);
    if (part.type !== 'handwriting' && part.type !== 'correction') {
      if (part.requireHiragana && !isHiragana(value)) return {status:'wrong',text:'ひらがなで答えましょう。'};
      if (prototype && part.acceptedReadings?.includes(normalizeReading(value))) return {status:'correct'};
      if (!session.mock && elementaryReviewSlot?.startsWith('language/') &&
          part.acceptedReadings?.some(reading=>normalizeReading(reading)===normalizeReading(value))) {
        return {status:'correct'};
      }
      return markReading(part,value);
    }
    if (!session.mock && part.type === 'handwriting' && part.practiceOnly && part.practiceWritingVariant &&
        Array.from({length:part.boxes},(_,index)=>value?.[index]?.length).every(Boolean)) {
      return {status:'unavailable',text:'「'+part.answer+'」「'+part.practiceWritingVariant+'」のどちらかを解答例で自己確認してください。'};
    }
    const correction = part.type === 'correction';
    const strokes = correction ? [value?.[1]] : value;
    const tail = part.kanaTail && String(value?.[part.boxes] || '');
    const marks = [];
    for (const [index,char] of [...part.answer].entries()) {
      if (!strokes?.[index]?.length) {
        marks.push({status:'blank'});
        continue;
      }
      try {
        if (prototype) {
          const recognizer = prototype.loadWritingRecognizer === false ? undefined : await recognition();
          marks.push(await prototype.judgeWriting(char,fitOverflowInk(strokes[index]),paths(char),recognizer,prototype.acceptedForms[char]));
        } else {
          await shapeReady();
          marks.push(await judgeWriting(char,strokes[index],paths(char),await recognition(),{childFriendly:true}));
        }
      } catch {
        marks.push({status:'unavailable',text:'読み取れませんでした。お手本と比べてください。'});
      }
    }
    const acceptedTails=prototype || (!session.mock && elementaryReviewSlot?.startsWith('language/')) ?
      part.acceptedKanaTails || [] : [];
    if (part.kanaTail && ((part.requireHiragana && !isHiragana(tail)) ||
        ![part.kanaTail,...acceptedTails].includes(normalizeReading(tail)))) {
      return {status:'wrong',text:'送り仮名は「' + part.kanaTail + '」です。'};
    }
    if (part.kanaTail && part.requireWholeAnswer && marks[0]?.status === 'blank') {
      return {status:'wrong',text:'漢字と送り仮名の両方を書きましょう。'};
    }
    if (correction && value?.[0] !== part.position) {
      return {status:'wrong',text:'直すのは「' + [...part.text][part.position] + '」です。'};
    }
    if (marks.length === 1) return marks[0];
    const issue = ['wrong','blank','unavailable','review'].map(status => marks.find(mark => mark.status === status)).find(Boolean);
    if (!issue) return {status:'correct'};
    return issue.status === 'blank' && hasAnswer(strokes) ? {status:'wrong',text:'すべての漢字を書きましょう。'} : issue;
  }

  async function evaluate(q,value,drafts) {
    const grouped = Boolean(q.items || q.pair);
    const values = grouped ? [...(value || [])] : [value];
    const marks = [];
    for (const [i,part] of (q.items || q.pair || [q]).entries()) {
      try {
        if (part.kanaTail && drafts?.[i]?.length && !values[i]?.[part.boxes]) {
          const written = Array.from({length:part.boxes},(_,index) => values[i]?.[index] || []);
          const [tail] = await readKana(drafts[i]);
          if (!tail) throw Error('No reading candidates');
          values[i] = [...written,tail];
        } else if (!hasAnswer(values[i]) && drafts?.[i]?.length && (part.type || q.type) === 'reading-choice') {
          [values[i]] = await readKana(drafts[i]);
          if (!values[i]) throw Error('No reading candidates');
        }
        marks.push(await evaluatePart(part,values[i]));
      } catch {
        marks.push({status:'unavailable',text:'ひらがなを よみとれませんでした。'});
      }
    }
    const answer = grouped ? (values.length ? values : null) : values[0];
    return {id:q.id,sectionId:q.sectionId,answer:answer ?? null,marks};
  }

  function lock(locked) {
    busy = locked;
    $('play').inert = locked;
    if (locked) $('check').disabled = true;
  }

  async function checkPractice(reveal = false) {
    if (busy || checked || !session || session.mock) return;
    const q = byId.get(session.ids[session.index]);
    const value = reveal ? undefined : session.answers[q.id];
    if (!reveal && !answered(q.id)) return;
    if (!reveal) sound.unlock();
    lock(true);
    $('play-status').textContent = 'こたえを みています…';
    checked = await evaluate(q,value,reveal ? undefined : session.kanaInk[q.id]);
    if (elementaryAssessment && (reveal || meaningViewedFor === q.id || (q.items || q.pair || [q]).some(part=>part.practiceCue && part.cue))) {
      checked.assisted = true;
      if (reveal) checked.revealed = true;
    }
    session.rows[q.id] = checked;
    $('play-status').textContent = '';
    lock(false);
    const correct = showFeedback(q,checked);
    if (!reveal && correct) sound.play('correct');
  }

  function showFeedback(q,row) {
    const correct = row.marks.every(mark => mark.status === 'correct');
    const text = row.marks.map((mark,i) => {
      const part = (q.items || q.pair || [q])[i];
      return symbols[mark.status] + ' ' + (mark.text || 'こたえは「' + part.answer + (part.kanaTail || '') + '」');
    }).join('　');
    $('feedback').append(element('p',correct && !row.marks.some(mark => mark.text && mark.text !== 'はなまる！') ? '○ ばっちり！' : text));
    for (const [index,part] of (q.items || [q]).entries()) {
      if (part.type === 'exam-ink') $('feedback').append(examInkComparison(part,q.items ? row.answer?.[index] : row.answer,paths));
    }
    const radical = q.sectionId === 'radical-pair' && radicalHint(q.id,{afterAnswer:true,answerForm:q.radicalAnswerForm});
    if (radical) $('feedback').append(radical);
    if (q.explanation) $('feedback').append(element('p',q.explanation));
    if (meaningViewedFor === q.id) $('feedback').append(element('p','ことばの意味を見た問題です。'));
    if (q.type === 'stroke-order' || q.items?.[0].type === 'stroke-order') $('feedback').append(strokeGuide(q.char || q.items[0].char,{animate:true}));
    if (q.type === 'handwriting' && !correct) {
      [...q.answer].forEach((char,i) => {
        const frame = $('question').querySelectorAll('.ink-frame')[i];
        if (frame) frame.prepend(strokeGuide(char));
        $('feedback').append(strokeGuide(char,{animate:true}));
      });
    }
    $('question').inert = true;
    $('check').hidden = true;
    $('reveal').hidden = true;
    $('next').hidden = false;
    $('next').textContent = session.index === session.ids.length - 1 ? 'ふりかえりへ' : 'つぎへ';
    if (q.type === 'handwriting' && !correct) $('feedback').append(button('かきなおす',() => retry(q)));
    if (prototype) $('next').focus({preventScroll:true});
    return correct;
  }

  function next(offset) {
    if (busy) return;
    if (!session.mock && !checked) return;
    const index = session.index + offset;
    if (index === session.ids.length) {
      if (!session.mock) finish();
      return;
    }
    if (index < 0) return;
    checked = null;
    session.index = index;
    persistTest();
    $('question').inert = false;
    renderQuestion();
  }

  async function finish(timedOut = false) {
    if (busy || !session || $('play').hidden) return;
    lock(true);
    $('play-status').textContent = 'こたえを まとめています…';
    try {
      const rows = [];
      for (const id of session.ids) {
        const q = byId.get(id);
        const row = session.rows[id] || await evaluate(q,session.answers[id],session.kanaInk[id]);
        if (session.mock || prototype) {
          row.kanjiKanaInk = (q.items || q.pair || [q]).map((part,index)=>Boolean(session.kanaInk[id]?.[index]?.length));
        }
        rows.push(row);
      }
      result = {id:session.id,date:Date.now(),mock:session.mock,rows,reviewedBank:true,reviewRevision,format:session.format};
      if (elementaryAssessment) {
        result.assessmentMode = session.assessmentMode || (session.mock ? 'retry' : 'practice');
        if (session.unitId) result.unitId = session.unitId;
      }
      if (result.mock || prototype) {
        result.kanjiReviewVersion = kanjiReviewVersion;
        result.kanjiReviewTimedOut = timedOut;
      }
      tally();
      saveResult();
      if (!result.mock) sound.play('finish');
      renderResult();
    } finally {
      lock(false);
    }
  }

  const newGroup = prototype && {
    grade:prototype.grade.id,characters:prototype.newCharacters,priorGroups:prototype.priorCharacterGroups,
  };
  function saveResult(countProgress = true) {
    if (result.mock && result.kanjiReviewVersion === kanjiReviewVersion) {
      const scope = fixedPapers ? newGroup : undefined;
      result.kanjiErrors = collectKanjiReview(result,byId,curriculum,state.history,scope).errors;
    }
    const setLastResult = !prototype?.keepLastMockResult || !fixedPapers || result.mock;
    const assessmentSlot = result.assessmentMode==='unseen' ? 'lastUnseenResult' :
      result.assessmentMode==='supplement' ? 'lastSupplementResult' : result.assessmentMode==='retry' ? 'lastMockResult' : resultSlot;
    const rememberResult = !reviewOrigin && setLastResult;
    if (elementaryAssessment && rememberResult) state[resultSlot] = result;
    storage.finish(result,countProgress,{rememberResult,resultSlot:assessmentSlot});
  }

  function tally() {
    const scoringBank = result.assessmentMode==='supplement' ? supplementBank :
      result.assessmentMode==='practice' ? {...bank,sections:practiceSections} :
      result.mock && result.format ? {...bank,sections:examSections(bank,result.format)} : bank;
    const scoringRows = result.assessmentMode==='practice' ? result.rows.map(row=>({...row,
      marks:row.assisted ? [] : row.marks.filter(mark=>!isPendingMark(mark))
    })) : result.rows;
    result.sections = scoreRows(scoringRows,scoringBank,false);
    result.score = result.sections.reduce((sum,row) => sum + row.points,0);
    result.pending = result.rows.reduce((count,row) => count + row.marks.filter(isPendingMark).length,0);
  }

  function updateScore() {
    const displaySections = prototype?.trackReviewedProgress ? result.sections.map(section=>{
      const unit = sectionFor({sectionId:section.id},result.format).pointsPerQuestion;
      const pending = result.rows.filter(row=>row.sectionId===section.id)
        .reduce((count,row)=>count+row.marks.filter(isPendingMark).length,0);
      return {...section,possible:section.possible-pending*unit};
    }) : result.sections;
    const possible = (result.mock ? result.sections : displaySections).reduce((sum,row) => sum + row.possible,0);
    $('result-score').textContent = !possible && prototype?.trackReviewedProgress
      ? '採点済みの解答はありません'
      : result.score + ' / ' + possible + 'てん' +
        (result.mock && result.score >= bank.passScore ? '　ごうかくの めやすに とどいたよ！' : '');
    if (result.assessmentMode === 'practice' && !possible) {
      const assisted = result.rows.some(row => row.assisted) ? 'ヒントを見て練習したよ。' : '';
      const pending = result.pending ? 'まだ、答えを確認できていない問題があるよ。' : '';
      $('result-score').textContent = assisted + pending + 'ひとりで答えた問題の点数は、まだありません。';
    } else if (result.assessmentMode) {
      const threshold = result.assessmentMode==='unseen' ?
        (result.pending ? '採点が確定してから判定します' :
          result.score >= bank.passScore ? '合格の目安に到達' : '合格の目安まで '+(bank.passScore-result.score)+'点') :
        result.assessmentMode==='retry' ? '再挑戦の参考点' :
        result.assessmentMode==='supplement' ? '補足の得点' : '練習の記録';
      $('result-score').textContent = modeLabels[result.assessmentMode]+' '+result.score+' / '+possible+'点。'+threshold+'。';
    }
    if (result.pending) $('result-score').append(element('small','　要確認 ' + result.pending + '問（得点に未反映）'));
    $('result-bars').replaceChildren(...displaySections.filter((_,index)=>result.sections[index].possible)
      .map(row => formatBar(row.title,row.points,row.possible)));
    if (result.assessmentMode) {
      const counts = assessmentSections(result);
      for (const row of displaySections.filter(section=>counts[section.id])) {
        $('result-bars').append(element('p',row.title+' '+assessmentText(counts[row.id])));
      }
    }
  }

  function comparison(char,strokes) {
    const group = element('div','','review-images');
    const self = element('figure'), model = element('figure');
    self.append(inkCanvas(strokes),element('figcaption','かいた 字'));
    model.append(strokeGuide(char),element('figcaption','おてほん'));
    group.append(self,model);
    return group;
  }

  const reviewQuestions = new Map();
  function refreshKanjiReview() {
    kanjiPanel.replaceChildren();
    if (!result.mock && !prototype) return;
    const origin = result;
    const excluded = new Set(result.rows.map(row=>row.id));
    const model = collectKanjiReview(result,byId,curriculum,state.history,newGroup);
    const mockLink = fixedPapers && result.mock && state.lastMockResult?.id === result.id;
    const practiceButtons = new Map();
    const focusReading = elementaryAssessment && result.mock;
    const readingMistakes = new Map();
    if (focusReading) for (const group of model.groups) for (const entry of group.asked) {
      const wrong = entry.skills.get('reading')?.refs.filter(ref=>ref.status === 'wrong') || [];
      if (wrong.length) readingMistakes.set(entry.char,new Set(wrong.map(({id,index})=>{
        const q = byId.get(id);
        return (q.items || q.pair || [q])[index].answer;
      })));
    }
    const reviewExclusions = (focusReading || membershipPractice.length) ? origin.rows.map(row=>{
      const q = byId.get(row.id);
      return [row.id,q ? reviewQuestionFingerprints(q) : []];
    }) : [];
    const loadRelatedReview = (sources,matches,unavailable,sectionId,existing) => {
      if (!sources.length || existing.length >= 2) {
        return existing.length ? () => begin(existing,false,undefined,origin) : null;
      }
      return async (action,announce) => {
        action.disabled = true;
        announce('復習問題を読み込んでいます。');
        try {
          const rows = await Promise.all(sources.map(async source=>{
            const [,,,path,id] = source;
            const q = (await loadReviewBank(path)).get(id);
            if (startupQuestionIds.has(id) || !matches(q,source,curriculum,bank.schoolGrade)) return null;
            return {...q,sectionId:sectionId || q.sectionId,practiceOnly:true};
          }));
          if (!action.isConnected || action.closest('[hidden]') || result !== origin) return;
          const candidates = distinctPracticeQuestions([...existing,...rows.filter(Boolean)],reviewExclusions);
          if (candidates.length) {
            for (const q of candidates) byId.set(q.id,q);
            announce('');
            begin(candidates,false,undefined,origin);
          } else announce(unavailable);
        } catch {
          if (!action.isConnected || action.closest('[hidden]') || result !== origin) return;
          if (existing.length) {
            announce('');
            begin(existing,false,undefined,origin);
          } else announce('復習問題を読み込めませんでした。もう一度お試しください。');
        } finally {
          action.disabled = false;
        }
      };
    };
    const startRelatedReading = (char,expected) => {
      const existing = readingReviewPractice(bank,reviewPractice,char,reviewExclusions,shuffle,expected);
      const sources = readingSources.filter(([grade,target,reading])=>
        Number(grade) === bank.kankenGrade && target === char && expected.has(reading));
      return loadRelatedReview(sources,matchesReadingReference,'同じ字・同じ読みの別問題はありません。',undefined,existing);
    };
    const practiceFor = (char,skill) => {
      if (skill === 'other') return null;
      if (mockLink) {
        const refs = skill === 'reading' ? model.groups.flatMap(group=>group.asked.find(entry=>entry.char===char)?.skills.get(skill)?.refs || []) : [];
        const wrong = refs.filter(ref=>ref.status === 'wrong');
        const expectedReadings = [...new Set((wrong.length ? wrong : refs).map(({id,index})=>{
          const q = byId.get(id);
          return q && (q.items || q.pair || [q])[index]?.answer;
        }).filter(Boolean))];
        return () => launchLinkedPractice({char,skill,expectedReadings});
      }
      const key = char + '/' + skill;
      if (!practiceButtons.has(key)) {
        const useDedicated = skill === 'radical' && membershipPractice.length;
        if (focusReading && skill === 'reading' && readingMistakes.has(char)) {
          practiceButtons.set(key,startRelatedReading(char,readingMistakes.get(char)));
        } else if (focusReading && skill === 'writing') {
          const candidates = shuffle(kanjiPracticePool(bank,char,skill,excluded));
          const shared = kanjiPracticePool({questions:reviewPractice.filter(q=>q.ownerGrade)},char,skill,excluded);
          const practice = distinctPracticeQuestions([...candidates,...shared],reviewExclusions);
          const sources = writingSources.filter(([grade,target])=>Number(grade) === bank.kankenGrade && target === char);
          practiceButtons.set(key,loadRelatedReview(sources,matchesWritingReference,
            '同じ字を書く別問題はありません。','sentence-writing',practice));
        } else {
          const pool = shuffle(kanjiPracticePool(useDedicated ? {questions:membershipPractice} : bank,char,skill,excluded));
          const practice = useDedicated ? distinctPracticeQuestions(pool,reviewExclusions) : pool.slice(0,3);
          practiceButtons.set(key,practice.length ? () => begin(practice,false,undefined,origin) : null);
        }
      }
      return practiceButtons.get(key);
    };
    const openQuestion = id => {
      const question = reviewQuestions.get(id);
      if (!question) return;
      question.open = true;
      question.querySelector('summary').focus();
      question.scrollIntoView({block:'nearest'});
    };
    kanjiPanel.append(renderKanjiReview(model,result,newGroup?.grade ?? bank.schoolGrade,practiceFor,openQuestion,
      prototype ? {label:prototype.newCharacterLabel || prototype.grade.label+'の新出漢字（5級との差）',
        priorLabel:prototype.priorCharacterLabel,wrongOnly:Boolean(mockLink)} :
        {focusSkills:[...(focusReading ? ['reading','writing'] : []),...(membershipPractice.length ? ['radical'] : [])]}));
    const phraseErrors = mockLink ? phraseReviewErrors(result,byId) : [];
    if (phraseErrors.length) {
      const block = element('section','','kanji-review');
      const title = element('h2','語句の誤答を練習');
      title.id = 'phrase-review-title';
      block.setAttribute('aria-labelledby',title.id);
      block.append(title);
      if (phraseErrors.some(({id,index,target})=>!hasSamePhraseReview(id,index,target))) {
        block.append(element('p','同じ語の別文脈がない欄では、元の問題から語の意味や表記を確認できます。'));
      }
      const list = element('ul','','kanji-review-list');
      for (const {id,index,target} of phraseErrors) {
        const item = element('li','','kanji-review-item');
        const labels = phraseReviewLabels(target);
        const number = origin.rows.findIndex(row=>row.id===id)+1;
        const question = byId.get(id);
        const subpart = (question?.items || question?.pair)?.length > 1 ? 'の'+(index+1) : '';
        const label = '問題'+number+subpart+'　'+labels.family+'・'+labels.skill;
        item.append(element('strong',label));
        const start = (mode,text) => {
          const action = button(text,()=>launchLinkedPractice({phrase:{id,index,target,mode}}));
          action.setAttribute('aria-label',label+'：'+text);
          action.dataset.phraseReviewSlot = id+'/'+index+'/'+mode;
          item.append(action);
        };
        start('other',labels.other);
        if (hasSamePhraseReview(id,index,target)) start('same',labels.same);
        item.append(button('元の問題を見る',()=>openQuestion(id)));
        list.append(item);
      }
      block.append(list);
      kanjiPanel.prepend(block);
    }
    if (focusReading) {
      const getLanguageCandidates=()=>{
        if (!languageCandidates) {
          const mocks=bank.questions.filter(q=>!q.practiceOnly);
          const existing=elementaryLanguageCandidates([...bank.questions,...reviewPractice],mocks);
          const extras=languageContexts(bank,curriculum,existing);
          const approved=elementaryLanguageCandidates(extras,mocks);
          approved.forEach(({q})=>byId.set(q.id,q));
          languageCandidates=[...existing,...approved].map(({q})=>q);
        }
        return elementaryLanguageCandidates(languageCandidates,origin.rows.map(row=>byId.get(row.id)).filter(Boolean));
      };
      const languageReview=renderElementaryLanguageReview(origin,byId,getLanguageCandidates,openQuestion,(questions,slot)=>{
        elementaryReviewSlot=slot;
        begin(questions,false,undefined,origin);
      });
      if (languageReview) kanjiPanel.prepend(languageReview);
    }
    if (slotPractice.size) {
      const mistakes = radicalSlotMistakes(origin,byId);
      if (mistakes.length) {
        const block = element('section','','kanji-review');
        block.append(element('h2','まちがえた部首の問題を練習'));
        const list = element('ul','','kanji-review-list');
        const seen = origin.rows.map(row=>{
          const q = byId.get(row.id);
          return [row.id,q ? reviewQuestionFingerprints(q) : []];
        });
        for (const {key,label} of mistakes) {
          const item = element('li','','kanji-review-item');
          item.append(element('span',label));
          const candidate = slotPractice.get(key);
          const practice = candidate ? distinctPracticeQuestions([candidate],seen) : [];
          if (practice.length) {
            const slot=bank.kankenGrade===9?'radical/'+key:null;
            const action = button('別の問題で練習',()=>{
              if (slot) elementaryReviewSlot=slot;
              begin(practice,false,undefined,origin);
            });
            if (slot) action.dataset.elementaryReviewSlot=slot;
            action.setAttribute('aria-label',label+'：別の問題で練習');
            item.append(action);
          } else item.append(element('p','別の問題はありません。'));
          list.append(item);
        }
        block.append(list);
        kanjiPanel.prepend(block);
      }
    }
    const formatMistakes = focusReading ? elementaryFormatErrors(origin,byId) : [];
    if (focusReading) {
      const strokeReview=renderElementaryStrokeReview(origin,byId,curriculum,bank.schoolGrade,openQuestion);
      if (strokeReview) kanjiPanel.prepend(strokeReview);
    }
    if (formatMistakes.length) {
      const block=element('section','','kanji-review');
      const title=element('h2','まちがえた ことばの問題を練習');
      title.id='elementary-format-review-title';
      block.setAttribute('aria-labelledby',title.id);
      block.append(title);
      const list=element('ul','','kanji-review-list');
      const sections=new Set(formatMistakes.map(({target})=>target.section));
      if(sections.has('sec6-word-write'))sections.add('sec7-sentence-write');
      const candidates=elementaryFormatCandidates(
        [...bank.questions,...reviewPractice,...formatPractice].filter(q=>sections.has(q.sectionId)),
        bank.questions.filter(q=>!q.practiceOnly && sections.has(q.sectionId)),
        origin.rows.map(row=>byId.get(row.id)).filter(Boolean)
      );
      for (const {id,index,rowIndex,label,target} of formatMistakes) {
        const item=element('li','','kanji-review-item');
        const markNumber=partCount(byId.get(id))>1 ? 'の'+(index+1) : '';
        const name='問題'+(rowIndex+1)+markNumber+'　'+label;
        item.append(element('strong',name));
        const addPractice = (mode,text,limit) => {
          const practice=elementaryFormatPractice(candidates,target,mode,limit);
          if (!practice.length) return false;
          const slot=id+'/'+index+'/'+mode;
          const action=button(text,()=>{
            elementaryReviewSlot=slot;
            begin(practice,false,undefined,origin);
          });
          action.setAttribute('aria-label',name+'：'+text);
          action.dataset.elementaryReviewSlot=slot;
          item.append(action);
          return true;
        };
        item.append(button('元の問題で確かめる',()=>openQuestion(id)));
        if (target.left) {
          const details=element('details');
          const words=target.left+' ・ '+target.right;
          const explanation=elementaryRelationExplanation(bank.kankenGrade,target);
          details.append(element('summary','同じことばの関係を確かめる'),element('p',words));
          if (explanation) details.append(element('p',explanation));
          item.append(details);
        } else if (target.kind==='completion' || target.kind==='kana-spelling') {
          const details=element('details');
          const spelling=target.kind==='kana-spelling';
          details.append(element('summary',spelling?'このことばの 書き方を確かめる':'この熟語の 意味と書く字を確かめる'));
          if (spelling) {
            details.append(element('p',target.word+'（'+target.answer+'）'));
            if (target.explanation) details.append(element('p',target.explanation));
          } else {
            const whole=[...target.word];
            const word=element('p');
            word.append(whole.slice(0,target.index).join(''),element('strong',target.answer),whole.slice(target.index+1).join(''));
            if (target.explanation) word.append('（'+target.explanation.reading+'）');
            details.append(word,element('p',(target.index+1)+'字目に「'+target.answer+'（'+target.reading+'）」を書きます。'));
            if (target.explanation) details.append(element('p',target.explanation.meaning));
          }
          item.append(details);
        } else if (target.kind==='word-slot' || target.kind==='reading-use' || target.kind==='reading-contrast') {
          const details=element('details');
          details.append(element('summary',target.kind==='word-slot'?'このことばで 書く字を確かめる':'この字の読みを確かめる'));
          if (target.kind==='word-slot') {
            details.append(element('p',target.word),element('p','書く字は「'+target.answer+'（'+target.reading+'）」です。'));
            if (target.cue) details.append(element('p','てがかり　'+target.cue));
          } else if (target.kind==='reading-use') {
            details.append(element('p',target.word+'（'+target.reading+'）は '+target.answer+'です。'));
            if (target.example) details.append(element('p',target.example.text+'（'+target.example.reading+'）'));
          } else for (const part of target.contexts) {
            details.append(element('p',part.before+part.target+part.after),element('p','「'+part.target+'」は「'+part.answer+'」と読みます。'));
          }
          item.append(details);
        } else if (target.formation && target.explanation) {
          const details=element('details');
          const {reading,note}=target.explanation;
          details.append(element('summary','同じことばの意味と漢字を確かめる'),
            element('p',target.word+'（'+reading+'）'),element('p',target.construction));
          if (target.clue) details.append(element('p','空らんの漢字の読みは「'+target.clue+'」です。'));
          details.append(element('p',note));
          item.append(details);
        } else addPractice('same','同じことばを別の文で練習',1);
        const otherLabel=target.left ? (target.kind==='similar'?'別の似た意味のことばを練習':'別の反対のことばを練習') :
          target.formation ? (target.section==='compound'?'別の熟語を作る':'別の文で漢字を選ぶ') :
          target.kind==='completion' ? '別の熟語を一字書く' :
          target.kind==='kana-spelling' ? '別のことばで ひらがなの書き方を練習' :
          target.kind==='word-slot' ? '同じ字を書く 別の問題をとく' :
          target.kind==='reading-use' ? '別の漢字で音読みと訓読みを練習' :
          target.kind==='reading-contrast' ? '別の字の読み分けを練習' : '別のことばで練習';
        if (!addPractice('other',otherLabel,target.kind==='word-slot'?2:3)) {
          item.append(element('p','この種類の別の練習問題はありません。'));
        }
        list.append(item);
      }
      block.append(list);
      kanjiPanel.prepend(block);
    }
    if (mockLink) {
      const status = element('p');
      status.id = 'review-link-status';
      status.role = 'status';
      kanjiPanel.append(status);
    }
  }

  function renderResult() {
    show('result');
    if (fixedPapers) {
      const paper = fixedPapers.get(result.format);
      $('result-title').textContent = paper ? paper.label+'の振り返り' : 'ふりかえり';
    }
    updateScore();
    resultHome.textContent = linkedReview || elementaryReviewSlot ? '模試の結果へ戻る' : reviewOrigin ? (prototype && !reviewOrigin.mock ? '練習の振り返りへ' : 'もぎテストの ふりかえりへ') : resultHomeLabel;
    $('review').replaceChildren();
    reviewQuestions.clear();
    teacherFocus(null);
    const counter = new Map();
    for (const [rowIndex,row] of result.rows.entries()) {
      const q = byId.get(row.id);
      const section = sectionFor(q,result.format);
      const number = (counter.get(section.id) || 0) + 1;
      const splitCounts = result.mock && q.examOnly && q.sectionId === 'stroke-pair' && partCount(q) === 2;
      counter.set(section.id,splitCounts ? number : number + partCount(q) - 1);
      const review = element('details');
      reviewQuestions.set(q.id,review);
      const statusText = mark => mark.manual === undefined ? symbols[mark.status] : mark.manual ? '○' : '×';
      const summaryText = () => 'だいもん ' + section.sectionNo + ' ・ ' + number +
        ((q.pair || q.items) ? (partCount(q) > 2 ? '〜' : '・') + (number + (splitCounts ? section.mockCount : partCount(q) - 1)) : '') + '　' + row.marks.map(statusText).join(' ');
      const summary = element('summary',summaryText());
      const loadFollowup = !reviewOrigin && (result.mock ? prototype?.mockReview : prototype?.practiceReview);
      const counterpart = !reviewOrigin && prototype?.characterReview?.(q);
      const reviewNotice = (loadFollowup || counterpart) && element('p');
      if (reviewNotice) reviewNotice.role = 'status';
      const lazyPractice = (label,load,rememberSelection = false) => button(label,async event=>{
        const control = event.currentTarget;
        const origin = result;
        control.disabled = true;
        reviewNotice.textContent = '別問を読み込んでいます。';
        try {
          const candidate = await load();
          if (!control.isConnected || result !== origin || $('result').hidden) return;
          if (!candidate) {
            reviewNotice.textContent = '対象の別問は準備中です。';
            return;
          }
          if (rememberSelection) {
            const recent = state.formatReviewRecent || [];
            state.formatReviewRecent = [...recent.filter(id=>id!==candidate.id),candidate.id].slice(-100);
            storage.save();
          }
          byId.set(candidate.id,candidate);
          begin([candidate],false,undefined,origin);
        } catch {
          reviewNotice.textContent = '別問を読み込めませんでした。再試行できます。';
        } finally {
          control.disabled = false;
        }
      });
      const nextExercise = loadFollowup && lazyPractice('同じ形式の別問を解く',
        ()=>loadFollowup(q,state.formatReviewRecent || []),true);
      let matchedCounterpart;
      let resolvingCounterpart = false;
      const pairedExercise = counterpart && button(counterpart.label,()=>{
        byId.set(matchedCounterpart.id,matchedCounterpart);
        begin([matchedCounterpart],false,undefined,result);
      });
      const wrong = mark=>mark.manual === false || (mark.manual === undefined && mark.status === 'wrong');
      const refreshNextExercise = () => {
        if (nextExercise) nextExercise.hidden = !row.marks.some(wrong);
        if (!pairedExercise) return;
        const needsReview = wrong(row.marks[counterpart.index]);
        pairedExercise.hidden = !needsReview || !matchedCounterpart;
        if (!needsReview || !review.open || resolvingCounterpart || matchedCounterpart !== undefined) return;
        resolvingCounterpart = true;
        counterpart.load().then(candidate=>{
          matchedCounterpart = candidate || null;
          refreshNextExercise();
        }).catch(()=>{
          if (review.isConnected) reviewNotice.textContent = '別問を読み込めませんでした。振り返りを開き直すと再試行できます。';
        }).finally(()=>{ resolvingCounterpart = false; });
      };
      if (pairedExercise) review.addEventListener('toggle',refreshNextExercise);
      review.append(summary);
      if (teacherEnabled) {
        summary.addEventListener('focusin',()=>teacherFocus(q,rowIndex+1,partCount(q)===1 ? 1 : undefined));
        summary.addEventListener('click',()=>teacherFocus(q,rowIndex+1,partCount(q)===1 ? 1 : undefined));
      }
      if (q.retired || (q.revised && !result.reviewedBank) || q.reviewRevision > (result.reviewRevision || 0)) {
        review.append(element('p','この問題はその後に修正しました。表示の採点は修正前の記録です。'));
        $('review').append(review);
        continue;
      }
      if (q.archiveNote) review.append(element('p',q.archiveNote));
      const radical = q.radical ? radicalClue(q) : radicalHint(q.id,{afterAnswer:q.sectionId === 'radical-pair',answerForm:q.radicalAnswerForm});
      if (radical) review.append(radical);
      if (q.context) review.append(contextPrompt(q,number));
      for (const [index,part] of (q.items || q.pair || [q]).entries()) {
        if (part.type === 'stroke-order') review.append(strokeGuide(part.char,{highlight:part.highlightStroke}));
        else if (part.type === 'correction') review.append(element('p',part.text));
        else review.append(promptFor(part));
        const mark = row.marks[index];
        const written = ['handwriting','correction','exam-ink'].includes(part.type);
        const answer = part.answer;
        const userValue = q.pair || q.items ? row.answer?.[index] : row.answer;
        if (!written && hasAnswer(userValue)) review.append(element('p','あなたの こたえ　' + (Array.isArray(userValue) ? userValue.join('') : userValue)));
        if (part.kanaTail && userValue?.[part.boxes]) review.append(element('p','あなたの送り仮名　' + userValue[part.boxes]));
        const verdict = element('p');
        const renderVerdict = () => {
          verdict.className = 'mark-' + (mark.manual === undefined ? mark.status : mark.manual ? 'correct' : 'wrong');
          const correctAnswer = part.boxLabels ? [...answer].map((char,i) => part.boxLabels[i]+'「'+char+'」').join('、') :
            'こたえは「'+answer+(part.kanaTail || '')+'」';
          verdict.textContent = statusText(mark)+'　'+correctAnswer;
        };
        renderVerdict();
        review.append(verdict);
        const term = wordReadingFor(q,index);
        if (term) review.append(element('p',term.note || '「'+term.word+'」は、ことば全体で「'+term.reading+'」と読みます。'));
        if (elementaryAssessment && q.sectionId==='sound-pair' && part.referenceReading && !part.word?.includes('（')) {
          review.append(element('p','ことばの読み　'+part.referenceReading));
        }
        const soundNote=elementaryAssessment && !q.supersededBy && elementaryHomophoneNote(q,part);
        if (soundNote) review.append(element('p',soundNote));
        if (mark.text) review.append(element('p',mark.text));
        if (part.explanation && q.items) review.append(element('p',part.explanation));
        if (!written) continue;
        if (part.type === 'exam-ink') review.append(examInkComparison(part,userValue,paths));
        else if (part.type === 'correction') review.append(comparison(answer,userValue?.[1]));
        else [...answer].forEach((char,position) => review.append(comparison(char,userValue?.[position])));
        if (!q.supersededBy && (result.mock || result.confirmedProgress) && ['review','unavailable'].includes(mark.status)) {
          const label = element('label',prototype?.trackReviewedProgress ? '解答例で自己確認' : '先生や おうちの 人と たしかめる');
          const select = document.createElement('select');
          const autoLabel = prototype?.trackReviewedProgress ? '確認を保留' : 'じどうの てんすう';
          for (const [value,text] of [['auto',autoLabel],['yes','○にする'],['no','×にする']]) select.add(new Option(text,value));
          select.value = mark.manual === undefined ? 'auto' : mark.manual ? 'yes' : 'no';
          if (teacherEnabled) select.addEventListener('focusin',()=>teacherFocus(q,rowIndex+1,index+1));
          select.onchange = () => {
            const manual = select.value === 'auto' ? undefined : select.value === 'yes';
            storage.setManualMark(result,row.sectionId,mark,manual);
            summary.textContent = summaryText();
            renderVerdict();
            refreshNextExercise();
            tally();
            updateScore();
            saveResult(false);
            refreshKanjiReview();
          };
          label.append(select);
          review.append(label);
        }
      }
      if (q.type === 'handwriting') review.append(button('もういちど かく',() => retry(q)));
      for (const part of prototype ? q.items || q.pair || [] : []) {
        if (part.type === 'handwriting') review.append(button('「'+part.answer+'」を書き直す',() => retry(part)));
      }
      if (q.explanation) review.append(element('p',q.explanation));
      refreshNextExercise();
      if (nextExercise) review.append(nextExercise);
      if (pairedExercise) review.append(pairedExercise);
      if (reviewNotice) review.append(reviewNotice);
      prototype?.formatPrompt?.(review);
      $('review').append(review);
    }
    refreshKanjiReview();
    $('result-title').focus();
  }

  function retry(q) {
    let strokes = [];
    const changed = value => {
      strokes = value;
      check.disabled = !hasAnswer(strokes);
    };
    const board = prototype || bank.kankenGrade < 10 ?
      gradePart(q,null,null,changed,{bank,paths,session:q.requireWholeAnswer ? null : session,settings,recognition}) :
      handwriting(q.boxes,[],changed,{friendly:true}).board;
    prototype?.formatPrompt?.(board);
    const response = element('p');
    response.setAttribute('role','status');
    const check = button('こたえあわせ',async () => {
      const attempt = strokes;
      check.disabled = true;
      board.inert = true;
      response.textContent = 'みています…';
      try {
        const row = await evaluate(q,attempt);
        response.textContent = row.marks.map(mark => symbols[mark.status] + ' ' + (mark.text || '')).join('　');
      } finally {
        board.inert = false;
        check.disabled = false;
      }
    });
    check.disabled = true;
    $('retry-area').replaceChildren(...(bank.kankenGrade === 10 ? [promptFor(q)] : []),board,check,response);
    $('retry-dialog').showModal();
  }

  function tick() {
    if (!session?.mock || $('play').hidden) return;
    const seconds = secondsLeft(session);
    $('timer').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
    $('timer').hidden = settings.hideTime;
    $('toggle-clock').textContent = settings.hideTime ? 'じかんを みる' : 'じかんを かくす';
    $('toggle-timer').textContent = session.deadline === null ? 'とけいを うごかす' : 'とけいを とめる';
    if (seconds === 0 && !busy) {
      if ($('confirm-dialog').open) $('confirm-dialog').close('cancel');
      if ($('jump-dialog').open) $('jump-dialog').close();
      if ($('settings').open) $('settings').close();
      finish(true);
    }
  }

  function pause() {
    session.remaining = Math.max(0,session.deadline - Date.now());
    session.deadline = null;
  }

  function confirm(title, label, action) {
    const dialog = $('confirm-dialog');
    $('confirm-title').textContent = title;
    $('confirm-ok').textContent = label;
    dialog.returnValue = 'cancel';
    dialog.onclose = () => { if (dialog.returnValue === 'ok') action(); };
    dialog.showModal();
  }

  $('jump').onclick = () => {
    const visibleSections = session.assessmentMode==='supplement' ? supplementBank.sections :
      session.mock ? examSections(bank,session.format) : bank.sections;
    $('jump-list').replaceChildren(...visibleSections.map(section => {
      const group = element('section');
      group.append(element('h3',section.sectionNo + '　' + section.title));
      const grid = element('div','','jump-grid');
      session.ids.forEach((id,index) => {
        if (byId.get(id).sectionId !== section.id) return;
        const {first,last} = numberAt(index);
        const node = button(first === last ? first : first + (partCount(byId.get(id)) > 2 ? '〜' : '・') + last,() => {
          $('jump-dialog').close();
          session.index = index;
          persistTest();
          renderQuestion();
        });
        if (answered(id)) node.dataset.answered = '';
        node.setAttribute('aria-current',String(session.index === index));
        grid.append(node);
      });
      group.append(grid);
      return group;
    }));
    $('jump-dialog').showModal();
  };

  for (const section of bank.sections) $('section').add(new Option(section.sectionNo + '　' + section.title,section.id));
  $('unit').add(new Option('ぜんぶの たんげん',''));
  for (const grade of curriculum.grades.filter(row => row.grade <= bank.schoolGrade)) {
    if (bank.kankenGrade === 10 && grade.grade !== bank.schoolGrade) continue;
    for (const unit of unitsFor(curriculum,grade.grade)) {
      $('unit').add(new Option((bank.kankenGrade < 10 ? grade.grade + '年・' : '') +
        unit.volume + '・' + unit.title + ' まで',unit.id));
    }
  }
  $('section').onchange = $('unit').onchange = $('count').onchange = refreshPool;
  const outline = $('exam-outline');
  const formatSelect = $('mock-format');
  const selectedFormat = () => formatSelect?.value || 'current';
  const entryUrl = new URL(location.href);
  if (teacherEnabled) {
    const reference = kankenReviewReference(entryUrl.searchParams,{
      hasUnit:id=>Array.from($('unit').options).some(option=>option.value===id),
      hasSection:id=>sections.has(id),
      hasProblem:id=>byId.has(id)
    });
    if (Object.keys(reference).length) {
      const note = element('aside');
      note.id = 'teacher-review-reference';
      const labels = [reference.unit ? '単元 '+reference.unit : '',
        reference.concept ? '形式 '+sections.get(reference.concept).title : '',
        reference.problem ? '問ID '+reference.problem : '',reference.step ? '位置 '+reference.step : ''].filter(Boolean);
      note.append(element('p','先生のレビュー '+labels.join('・')));
      if (reference.unit) note.append(button('報告された単元を選ぶ',()=>{
        $('unit').value = reference.unit;
        if (reference.concept && Array.from($('section').options).some(option=>option.value===reference.concept)) {
          $('section').value = reference.concept;
        }
        refreshPool();
      }));
      $('home').prepend(note);
    }
  }
  const fromPrintShortcut = entryUrl.searchParams.get('print')==='full';
  if (fromPrintShortcut) entryUrl.searchParams.delete('print');
  function refreshOutline() {
    if (!outline) return;
    if (prototype) {
      outline.replaceChildren(...prototype.grade.paper.sections.map(section => {
        const points = section.totalPoints ?? (section.count * section.points + (section.meaning ? section.meaning.count * section.meaning.points : 0));
        const supported = bank.sections.some(practice => practice.id === section.id);
        return element('li',section.title+' '+(fixedPapers ? section.count+'問・'+points+'点' : points+'点'+(supported ? '（練習あり）' : '（未実装）')));
      }));
      return;
    }
    outline.replaceChildren(...examSections(bank,selectedFormat()).map(section => {
      const count = section.mockCount * section.parts;
      return element('li','第' + section.sectionNo + '問　' + section.title + '　' + count + '問・' +
        count * section.pointsPerQuestion + '点');
    }));
  }
  if (formatSelect) formatSelect.onchange = refreshOutline;
  refreshOutline();
  $('mock-details').textContent = questionTotal + 'もん ・ ' + bank.timeLimitMinutes + 'ぷん ・ ' + bank.maxScore + 'てん';
  startPractice.onclick = () => {
    if (lazyBank) {
      const section = $('section').value;
      const set = Number($('unit').value);
      if (!lazyBank.count(section,set)) return;
      const label = $('unit').selectedOptions[0].textContent;
      return withPracticeLoad(startPractice,label,()=>lazyBank.selection(section,set),
        questions=>begin(questions.every(q=>q.practiceInOrder) ? questions : shuffle(questions)));
    }
    const {count,size,current,review,questions,requested,unitId} = practiceSelection();
    if (!count) return;
    if (prototype) {
      begin(questions.every(q=>q.practiceInOrder) ? questions : shuffle(questions));
      return;
    }
    const draw = (pool,limit) => practiceQuestions(pool,limit,bank,curriculum,unitId);
    if (!current) {
      begin(draw(questions,requested),false,undefined,null,undefined,unitId);
      return;
    }
    const first = draw(current,Math.min(size,current.length));
    begin([...first,...draw(review,size-first.length)],false,undefined,null,undefined,unitId);
  };
  function selectedMock() {
    const format = selectedFormat();
    const paper = fixedPapers?.get(format);
    return fixedPapers
      ? paper && {items:paper.questions,format:paper.id,label:paper.label}
      : !prototype && {items:mockQuestions(bank,Math.random,format),format};
  }
  const unseenStart = button('未見本番模試を始める',async () => {
    if (exposureUnavailable || unseenStart.disabled) return;
    unseenStart.disabled = true;
    const start = () => {
      if (savedTest()) return;
      const format = selectedFormat();
      try {
        const paper = reserveUnseen(localStorage,bank,format,legacyExposures(state,byId));
        if (!paper) {
          assessmentStatus.textContent = '未見の問題だけでは所定の大問をそろえられませんでした。「通常模試・再挑戦」を選べます。';
          return;
        }
        assessmentStatus.textContent = '';
        begin(paper,true,format,null,'unseen');
      } catch {
        exposureUnavailable = true;
        assessmentStatus.textContent = '出題履歴を確認・保存できません。未見本番模試は開始できません。';
      }
    };
    try {
      if (navigator.locks) await navigator.locks.request('kanken-elementary-exposure',start);
      else start();
    } finally {
      unseenStart.disabled = exposureUnavailable;
    }
  });
  const supplementalStart = button('補足分野テストを始める',()=>{
    begin(supplementBank.questions,true,undefined,null,'supplement');
  });
  if (elementaryAssessment) {
    unseenStart.id = 'start-unseen-mock';
    supplementalStart.id = 'start-supplement';
    $('start-mock').textContent = '通常模試・再挑戦';
    $('start-mock').before(unseenStart,supplementalStart,assessmentStatus,
      element('small','未見はこのブラウザーの出題記録で判定します。記録機能の追加前に見た問題の一部は判定できません。'));
  }
  $('start-mock').onclick = () => {
    const mock = selectedMock();
    if (mock) begin(mock.items,true,mock.format);
  };
  if (!prototype || (fixedPapers && prototype.printFixedMock !== false)) {
    const print = button('全範囲版を印刷（B4横・縦書き）', async () => {
      print.disabled = true;
      printStatus.textContent = '印刷用の問題を準備中…';
      try {
        const [{saveMockPrint},{supplementaryMock}] = await Promise.all([
          import('../mock-print-data.mjs?v=1'),import('../mock-print-scope.mjs?v=pre1-split-1')
        ]);
        const mock = selectedMock();
        if (!mock?.items.length) throw Error('No mock items');
        const {items:baseItems,format,label} = mock;
        const grade = String(bank.kankenGrade).replace(/^grade/u,'');
        const supplement = await supplementaryMock(grade,bank,baseItems);
        const items = [...baseItems,...supplement.items];
        const sections = [...examSections(bank,format),...supplement.sections];
        const snapshot = {grade,title:(grade.startsWith('pre') ? '準'+grade.slice(3) : grade)+'級',
          label:label || (format === 'stroke-ending' ? '筆順・とめ／はね' : ''),
          time:bank.timeLimitMinutes, max:bank.maxScore, sections,
          items,choices:mockChoices(items,true),fixed:Boolean(fixedPapers),
          strokes:Object.fromEntries(items.flatMap(q => (q.items || q.pair || [q]))
            .filter(p => p.type === 'stroke-order' || p.type === 'exam-ink').map(p => [p.char,paths(p.char)]))};
        const url = saveMockPrint(snapshot,entryUrl.href);
        remember(items);
        if (fromPrintShortcut) location.replace(url);
        else location.assign(url);
      } catch (error) {
        console.error(error);
        printStatus.textContent = '印刷用の問題を開けませんでした。もう一度お試しください。';
      } finally {
        print.disabled = false;
      }
    });
    const printStatus = element('p');
    printStatus.setAttribute('role','status');
    print.id = 'print-mock';
    const printNote = element('small','模試に出ない形式は、配点外の補足問題で印刷できます。');
    print.classList.add('mock-print-button');
    $('start-mock').after(print,printNote,printStatus);
  }
  $('start-weak').onclick = () => lazyBank
    ? withPracticeLoad($('start-weak'),'間違えた問題',async ()=>{
      const ids = await lazyBank.weakEntries(state.weak);
      return lazyBank.records(ids.slice(0,10));
    },questions=>begin(questions))
    : begin(weakPool().slice(0,10));
  $('resume-mock').onclick = () => {
    session = savedTest();
    if (!session) return;
    reviewOrigin = null;
    if (session.resumeClock) {
      session.deadline = Date.now() + session.remaining;
      delete session.resumeClock;
    }
    openSession();
  };
  $('discard-mock').onclick = () => confirm('中だんした テストを けす？','けす',() => {
    state.saved = null;
    storage.save();
    home();
  });
  $('leave-play').onclick = () => {
    if (session.mock) {
      if (session.deadline !== null) {
        pause();
        session.resumeClock = true;
      }
      persistTest();
      home();
    } else if (linkedReview) confirm('練習を終えますか？','模試の結果へ戻る',returnToMockReview);
    else if ((prototype?.practiceReview || prototype?.mockReview) && reviewOrigin) confirm('別問の練習を終了しますか？','振り返りに戻る',returnToReviewOrigin);
    else if (elementaryReviewSlot && reviewOrigin) confirm('練習を終えますか？','模試の結果へ戻る',returnToReviewOrigin);
    else confirm('れんしゅうを おえる？','ホームへ',home);
  };
  $('submit').onclick = () => confirm('もぎテストを おえる？','こたえあわせ',finish);
  $('check').onclick = () => checkPractice();
  if (prototype) $('question').addEventListener('keydown',event => {
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229 || !event.target.matches('input')) return;
    event.preventDefault();
    checkPractice();
  });
  $('reveal').onclick = () => checkPractice(true);
  $('previous').onclick = () => next(-1);
  $('next').onclick = () => next(1);
  function returnToReviewOrigin() {
    const slot=elementaryReviewSlot;
    elementaryReviewSlot=null;
    result = reviewOrigin;
    reviewOrigin = null;
    renderResult();
    if (slot) kanjiPanel.querySelectorAll('[data-elementary-review-slot]').forEach(action=>{
      if (action.dataset.elementaryReviewSlot===slot) action.focus();
    });
  }
  resultHome.onclick = () => {
    if (linkedReview) return returnToMockReview();
    if (!reviewOrigin) return home();
    returnToReviewOrigin();
  };
  $('last-result').onclick = () => {
    const savedResult = state[resultSlot];
    const showResult = () => { reviewOrigin = null; result = savedResult; renderResult(); };
    if (!lazyBank) return showResult();
    const ids = savedResult.rows.map(row=>row.id);
    return withPracticeLoad($('last-result'),'前回の結果',async ()=>{
      const questions = await lazyBank.records(ids);
      if (questions.length !== ids.length) throw Error('Incomplete practice result');
      return questions;
    },showResult);
  };
  $('export-records').onclick = storage.exportRecords;
  $('toggle-timer').onclick = () => {
    if (session.deadline === null) session.deadline = Date.now() + session.remaining;
    else pause();
    persistTest();
    tick();
  };
  $('toggle-clock').onclick = () => {
    settings.hideTime = !settings.hideTime;
    storage.save();
    tick();
  };
  $('open-settings').onclick = () => $('settings').showModal();
  for (const input of $('settings').querySelectorAll('[data-setting]')) {
    const property = input.dataset.setting;
    input.checked = settings[property];
    input.onchange = () => { settings[property] = input.checked; settingsChanged(); };
  }
  $('kana-mode').value = settings.kanaMode;
  $('kana-mode').onchange = () => { settings.kanaMode = $('kana-mode').value; settingsChanged(); };
  settingsChanged();
  $('boot').hidden = true;
  home();
  if (fromPrintShortcut) $('print-mock')?.click();
  else if (fixedPapers && reviewRoute.hash === '#kanji-review-result' && !$('last-result').hidden) {
    $('last-result').click();
    let phraseButton;
    try {
      const restored = JSON.parse(sessionStorage.getItem(reviewTicketKey));
      if (restored?.phrase && restored.resultId === result?.id) {
        const {id,index,mode} = restored.phrase;
        phraseButton = [...kanjiPanel.querySelectorAll('[data-phrase-review-slot]')]
          .find(action=>action.dataset.phraseReviewSlot === id+'/'+index+'/'+mode);
      }
    } catch {
      // The result remains available if a browser blocks session storage.
    }
    const title = phraseButton || $('kanji-review-title');
    if (title) {
      if (!phraseButton) title.tabIndex = -1;
      title.focus();
    }
  } else if (prototype && !fixedPapers && reviewRoute.hash === '#kanji-review-practice') {
    let ticket;
    let candidates = [];
    try {
      ticket = JSON.parse(sessionStorage.getItem(reviewTicketKey));
      const savedResult = state.lastMockResult;
      if (!ticket?.resultId || ticket.resultId !== savedResult?.id) ticket = null;
      else if (ticket.phrase) {
        const {id,index,target,mode} = ticket.phrase;
        const row = savedResult.rows.find(row=>row.id===id);
        const mark = row?.marks?.[index];
        if (savedResult.mock && savedResult.kanjiReviewVersion === kanjiReviewVersion && row?.sectionId === target?.section &&
            mark && mark.status!=='blank' && assessmentMark(row,mark)==='wrong') {
          candidates = phraseReviewPractice(shuffle(bank.questions),target,mode,ticket.exclusions);
        } else ticket = null;
      } else if (/^[\p{Unified_Ideograph}]$/u.test(ticket.char) && Object.hasOwn(reviewSkills,ticket.skill)) {
        candidates = fixedKanjiReviewPractice(bank,ticket.char,ticket.skill,ticket.exclusions,ticket.expectedReadings,shuffle);
      } else ticket = null;
    } catch {
      ticket = null;
    }
    if (candidates.length) {
      linkedReview = true;
      begin(candidates);
      $('leave-play').textContent = '模試の結果へ戻る';
    } else {
      const notice = element('section','','home-card');
      notice.setAttribute('aria-labelledby','linked-review-status');
      const unavailable = ticket?.phrase ? (ticket.phrase.mode==='same' ?
        '同じ語を別の文脈で確認できる問題はありません。' : '同じ技能を練習できる別の語の問題はありません。') :
        ticket ? '「'+ticket.char+'」の'+reviewSkills[ticket.skill]+'の別問題はありません。' : '模試の復習情報を読み込めませんでした。';
      const title = element('h2',unavailable);
      title.id = 'linked-review-status';
      title.tabIndex = -1;
      notice.append(title,button('模試の結果へ戻る',returnToMockReview));
      document.querySelector('.home-grid').before(notice);
      title.focus();
    }
  }
  setInterval(tick,250);
}

