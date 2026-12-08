// Short cues synthesized locally, with a soft attack and no audio downloads.
const cues = {
  hint: [[659, 0, .09], [784, .075, .12]],
  correct: [[523, 0, .13], [659, .085, .13], [784, .17, .17], [1047, .25, .22]],
  wrong: [[440, 0, .14], [392, .12, .2]],
  compare: [[523, 0, .13], [587, .10, .16]],
  answer: [[587, 0, .17]],
  finish: [[523, 0, .2], [659, .10, .2], [784, .20, .2], [1047, .30, .32]],
};

export function createPracticeSound(enabled) {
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

  async function play(cue) {
    stop();
    const request = playback;
    await unlock();
    if (request !== playback || !enabled || context?.state !== 'running') return;
    output = context.createGain();
    output.gain.value = .55;
    output.connect(context.destination);
    for (const [frequency, offset, duration] of cues[cue]) {
      const start = context.currentTime + offset;
      const note = context.createOscillator();
      const envelope = context.createGain();
      note.type = 'sine';
      note.frequency.value = frequency;
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(.12, start + .025);
      envelope.gain.exponentialRampToValueAtTime(.001, start + duration);
      note.connect(envelope).connect(output);
      note.start(start);
      note.stop(start + duration);
    }
  }

  function setEnabled(value) {
    enabled = value;
    if (!enabled) stop();
  }

  return {unlock, play, stop, setEnabled};
}
