const prefix = 'kanken-b4-mock-v1:';
export function saveMockPrint(snapshot, from) {
  const id = crypto.randomUUID();
  // Keep only the current paper for this tab. No history, online mock state, or student answers.
  for (const key of Object.keys(sessionStorage)) if (key.startsWith(prefix)) sessionStorage.removeItem(key);
  sessionStorage.setItem(prefix + id, JSON.stringify({...snapshot, from}));
  return new URL('./mock-print.html?paper=' + id, import.meta.url);
}
export function loadMockPrint(id) {
  return JSON.parse(sessionStorage.getItem(prefix + id) || 'null');
}