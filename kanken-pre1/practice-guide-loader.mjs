export function createPracticeGuideLoader(files, read, retry) {
  let pendingGuides;

  async function load(file) {
    try {
      return await read(file);
    } catch {
      try {
        return await retry(file);
      } catch {
        return {};
      }
    }
  }

  return async char => {
    pendingGuides ??= files.map(load);
    for (const pending of pendingGuides) {
      const strokes = (await pending)?.[char];
      if (Array.isArray(strokes)) return strokes;
    }
    return [];
  };
}
