const pitch = 4 * 109;
const move = (stroke, dy, column) => stroke.map(({x,y}) => ({x,y:y+dy,...(column === undefined ? {} : {column})}));

// Preserve the column that captured the pen-down even when the start point
// falls inside the extra margin. Older saved drafts used the y coordinate.
export function splitKanaColumns(strokes) {
  const columns = [[],[]];
  for (const stroke of strokes) {
    if (!stroke.length) continue;
    const start = stroke[0];
    const column = start.column ?? (start.y >= pitch ? 1 : 0);
    if (column === 0 || column === 1) columns[column].push(move(stroke,-column*pitch));
  }
  return columns;
}

export function joinKanaColumns(columns) {
  return columns.flatMap((strokes,column) => strokes.map(stroke => move(stroke,column*pitch,column)));
}
