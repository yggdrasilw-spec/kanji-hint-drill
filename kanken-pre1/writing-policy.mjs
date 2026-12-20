// Same contract as the existing local judge. This policy deliberately does not call its optional recognizer.
export function confirmWriting(char,strokes) {
  if (!strokes.length) return {status:'blank'};
  return {status:'unavailable',text:'この字は解答例と比べて自己確認してください。'};
}
