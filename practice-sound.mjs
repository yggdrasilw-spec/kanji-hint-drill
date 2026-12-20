// Short cues synthesized locally, with a soft attack and no audio downloads.
const cues = {
  hint: [[659, 0, .09], [784, .075, .12]],
  correct: [[523, 0, .13], [659, .085, .13], [784, .17, .17], [1047, .25, .22]],
  wrong: [[440, 0, .14], [392, .12, .2]],
  compare: [[523, 0, .13], [587, .10, .16]],
  answer: [[587, 0, .17]],
  finish: [[523, 0, .2], [659, .10, .2], [784, .20, .2], [1047, .30, .32]],
};

const kankenCues = {
  correct: [[392, 0, .115, .052], [523.25, .078, .145, .047]],
  finish: [[349.23, 0, .235, .043], [440, 0, .205, .029], [523.25, 0, .225, .025]],
};

function voice(context, output, frequency, start, duration, peak, attack) {
  const note = context.createOscillator();
  const envelope = context.createGain();
  note.type = 'sine';
  note.frequency.value = frequency;
  envelope.gain.setValueAtTime(.001, start);
  envelope.gain.exponentialRampToValueAtTime(peak, start + attack);
  envelope.gain.exponentialRampToValueAtTime(.001, start + duration);
  note.connect(envelope).connect(output);
  note.start(start);
  note.stop(start + duration);
}

export function createPracticeSound(enabled, {kanken = false} = {}) {
  let context;
  let output;
  let playback = 0;

  async function unlock() {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!enabled || !AudioContext) return;
    try {
      context ??= new AudioContext();
      if (context.state !== 'running') await context.resume();
    } catch {
      // Visual feedback also works on browsers that block audio.
    }
  }

  function stop() {
    playback++;
    output?.disconnect();
    output = undefined;
  }

  function speechActive() {
    if (!kanken) return false;
    const speech = globalThis.speechSynthesis;
    return speech?.speaking || speech?.pending;
  }

  async function play(cue) {
    stop();
    const notes = (kanken ? kankenCues : cues)[cue];
    if (!notes || speechActive()) return;
    const request = playback;
    await unlock();
    if (request !== playback || !enabled || context?.state !== 'running' || speechActive()) return;
    output = context.createGain();
    output.gain.value = kanken ? 1 : .55;
    output.connect(context.destination);
    const startAt = context.currentTime;
    for (const [frequency, offset, duration, peak] of notes) {
      const start = startAt + offset;
      if (kanken) {
        voice(context, output, frequency, start, duration, peak, .009);
        // Brief high partials give the struck notes a wooden attack.
        voice(context, output, frequency * 3.98, start, .039, peak * .19, .005);
        voice(context, output, frequency * 8.92, start, .023, peak * .065, .004);
      } else {
        voice(context, output, frequency, start, duration, .12, .025);
      }
    }
  }

  function setEnabled(value) {
    enabled = value;
    if (!enabled) stop();
  }

  return {unlock, play, stop, setEnabled};
}
