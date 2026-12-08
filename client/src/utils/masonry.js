// Never more columns than boards, so one or two boards stay a readable width instead of leaving empty columns.
// Above 2100px (wide monitors) a column is added every ~400px; keep in step with --board-cols in index.css.
export const masonryColumns = (count) => ({
  default: Math.min(count, 8) || 1,
  3300: Math.min(count, 7) || 1,
  2900: Math.min(count, 6) || 1,
  2500: Math.min(count, 5) || 1,
  2100: Math.min(count, 4) || 1,
  1400: Math.min(count, 3) || 1,
  1100: Math.min(count, 2) || 1,
  640: 1,
});

// The board area is sized to its columns (380px each + 16px gutter) and centred, so the heading and
// New board button line up with the first and last board however many boards there are.
export const boardAreaWidth = (count) => `calc(min(${Math.max(count, 1)}, var(--board-cols)) * 396px - 16px)`;
