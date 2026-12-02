// The last boards seen on this device, shown instantly on the next open while fresh ones load.
// Keyed by user so a second account on the same browser never sees the first one's boards; cleared on logout.
const PREFIX = "linkboard:boards:";

export const readCachedBoards = (uid) => {
  try {
    const boards = JSON.parse(localStorage.getItem(PREFIX + uid));
    return Array.isArray(boards) ? boards : null;
  } catch {
    return null;
  }
};

export const writeCachedBoards = (uid, boards) => {
  try { localStorage.setItem(PREFIX + uid, JSON.stringify(boards)); } catch { /* storage full or blocked: next open just loads normally */ }
};

export const clearCachedBoards = () => {
  try {
    Object.keys(localStorage).filter((key) => key.startsWith(PREFIX)).forEach((key) => localStorage.removeItem(key));
  } catch { /* storage blocked: nothing was cached */ }
};
