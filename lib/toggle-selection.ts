/** Dashboard-style multi-select where `null` means "All".
 * From All, clicking an item isolates it; further clicks add/remove.
 * Emptying the selection or selecting everything collapses back to All. */
export function toggleSelection(current: number[] | null, id: number, allIds: number[]): number[] | null {
  if (current === null) return allIds.length <= 1 ? null : [id];
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  return next.length === 0 || next.length === allIds.length ? null : next;
}
