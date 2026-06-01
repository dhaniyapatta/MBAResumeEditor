let _counter = 0;

export function generateId(prefix = 'id') {
  _counter += 1;
  return `${prefix}-${Date.now()}-${_counter}`;
}

/**
 * Returns a new array with items at fromIndex and toIndex swapped into correct
 * position (moves fromIndex item to toIndex).
 */
export function moveItem(arr, fromIndex, toIndex) {
  if (fromIndex === toIndex) return arr;
  const result = [...arr];
  const [removed] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, removed);
  return result;
}

/**
 * Strip HTML tags from a string, returning plain text.
 * Used for display contexts that should not render HTML (e.g. accordion titles).
 */
export function stripHtml(html) {
  return html ? html.replace(/<[^>]+>/g, '') : '';
}
