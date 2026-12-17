const assets = new URL('../assets/', import.meta.url);
const homographs = {ニ:'二', エ:'工', カ:'力', タ:'夕'};
export const canonicalKanji = char => homographs[char] || char;

export async function createRecognizer() {
  const ort = globalThis.ort;
  if (!ort) throw Error('実行ライブラリを読み込めません。');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = assets.href;
  const response = await fetch(new URL('labels.json', assets));
  if (!response.ok) throw Error('文字データを読み込めません。');
  const labels = await response.json();
  const session = await ort.InferenceSession.create(new URL('recognizer.onnx', assets).href, {
    executionProviders: ['wasm'], graphOptimizationLevel: 'all'
  });

  return async function recognize(canvas, kind = 'kanji') {
    const sample = document.createElement('canvas');
    sample.width = sample.height = 128;
    const context = sample.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 128, 128);
    context.drawImage(canvas, 0, 0, 128, 128);
    // DaKanji expects light ink on a black background.
    const pixels = context.getImageData(0, 0, 128, 128).data;
    const values = new Float32Array(128 * 128);
    for (let i = 0; i < values.length; i++) {
      values[i] = 255 - (.299 * pixels[i * 4] + .587 * pixels[i * 4 + 1] + .114 * pixels[i * 4 + 2]);
    }
    const output = await session.run({[session.inputNames[0]]:new ort.Tensor('float32', values, [1, 1, 128, 128])});
    const raw = Array.from(output[session.outputNames[0]].data);
    if (raw.length !== labels.length || raw.some(x => !Number.isFinite(x))) throw Error('認識結果を読み取れません。');
    let probabilities = raw;
    if (raw.some(x => x < 0) || Math.abs(raw.reduce((sum, x) => sum + x, 0) - 1) > .1) {
      const max = Math.max(...raw);
      const exp = raw.map(x => Math.exp(x - max));
      const sum = exp.reduce((total, x) => total + x, 0);
      probabilities = exp.map(x => x / sum);
    }
    return probabilities.map((confidence, i) => ({char:labels[i], confidence}))
      .filter(p => kind !== 'kana' || /^[ぁ-ゖー]$/.test(p.char))
      .sort((a, b) => b.confidence - a.confidence).slice(0, 5);
  };
}

