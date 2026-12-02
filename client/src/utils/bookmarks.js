import { getSiteName } from './linkPreview';

// Browser bookmark files (the "Netscape" HTML every browser imports and exports) to boards, and back.
// Import only ever adds: new boards, or new links at the end of an existing same-named board.

export const MAX_LINKS_PER_BOARD = 200; // mirrors the server's limits
export const MAX_BOARDS = 100;
const MAX_TITLE = 100;

// The same page saved two ways counts as one: http/https, www., a trailing slash and #section are ignored.
// The ?query is kept because it often changes the page (YouTube's ?v=).
export function urlKey(value) {
  try {
    const url = new URL(String(value).trim());
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const path = url.pathname.replace(/\/+$/, '');
    return `${url.hostname.toLowerCase().replace(/^www\./, '')}${path}${url.search}`;
  } catch {
    return null;
  }
}

// -> [{ title, links: [{ title, url }] }], one entry per folder that directly holds links.
// Nested folders are named by their path ("Dev / Tools"); the browser's toolbar folder is left out of child paths.
export function parseBookmarksHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: scripts in the file never run
  const folders = [];
  const loose = [];

  // Records each folder's direct links under its own path, then recurses into sub-folders.
  const collect = (dl, path, ownName) => {
    const direct = [];
    for (const dt of dl.querySelectorAll(':scope > dt')) {
      const anchor = dt.querySelector(':scope > a');
      const heading = dt.querySelector(':scope > h3');
      if (anchor) direct.push({ title: anchor.textContent.trim(), url: anchor.getAttribute('href') || '' });
      if (heading) {
        const name = heading.textContent.trim() || 'Untitled folder';
        const childList = dt.querySelector(':scope > dl') || (dt.nextElementSibling?.tagName === 'DL' ? dt.nextElementSibling : null);
        const isToolbar = heading.hasAttribute('personal_toolbar_folder');
        if (childList) collect(childList, isToolbar ? path : [...path, name], name);
      }
    }
    if (!direct.length) return;
    if (ownName === null) loose.push(...direct);
    else folders.push({ title: (path.length ? path.join(' / ') : ownName).slice(0, MAX_TITLE), links: direct });
  };

  const root = doc.querySelector('dl');
  if (root) collect(root, [], null);
  if (loose.length) folders.push({ title: 'Imported', links: loose });
  return folders;
}

// Bookmarks saved without a name carry the address as their title ("www.friv.com"); show the site's name instead.
const looksLikeAddress = (title) => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(title);
const readableTitle = ({ title, url }) => (title && !looksLikeAddress(title) ? title : getSiteName(url) || title || url);

// Turns the chosen folders into what will actually be sent, given the user's current boards.
export function planImport(folders, boards, { skipDuplicates = true } = {}) {
  const seen = new Set(skipDuplicates ? boards.flatMap((board) => (board.links || []).map((link) => urlKey(link.url))) : []);
  const ownByTitle = new Map(boards.filter((board) => board.isOwner).map((board) => [board.title.trim().toLowerCase(), board]));
  let newBoardsLeft = MAX_BOARDS - boards.filter((board) => board.isOwner).length;
  const items = [];
  let duplicates = 0;
  let invalid = 0;
  let overLimit = 0;

  for (const folder of folders) {
    const inFolder = new Set();
    const links = [];
    for (const link of folder.links) {
      const key = urlKey(link.url);
      if (!key) { invalid += 1; continue; }
      if (inFolder.has(key) || seen.has(key)) { duplicates += 1; continue; }
      inFolder.add(key);
      if (skipDuplicates) seen.add(key);
      links.push({ title: readableTitle(link).slice(0, 300), url: link.url.trim() });
    }
    if (!links.length) continue;

    let rest = links;
    const existing = ownByTitle.get(folder.title.trim().toLowerCase());
    if (existing) {
      const room = Math.max(0, MAX_LINKS_PER_BOARD - (existing.links?.length || 0));
      if (room > 0) items.push({ kind: 'merge', boardId: existing._id, title: existing.title, links: rest.slice(0, room) });
      rest = rest.slice(room);
    }
    // Whatever doesn't fit goes into "Name", "Name (2)"… (numbering continues after a merged board).
    for (let part = existing ? 2 : 1; rest.length; part += 1) {
      const chunk = rest.slice(0, MAX_LINKS_PER_BOARD);
      rest = rest.slice(MAX_LINKS_PER_BOARD);
      if (newBoardsLeft <= 0) { overLimit += chunk.length; continue; }
      newBoardsLeft -= 1;
      const suffix = part === 1 ? '' : ` (${part})`;
      items.push({ kind: 'new', title: folder.title.slice(0, MAX_TITLE - suffix.length) + suffix, links: chunk });
    }
  }
  return { items, duplicates, invalid, overLimit };
}

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Your own boards as folders, boards shared with you inside a "Shared with me" folder.
export function buildBookmarksHtml(boards) {
  const folder = (board, indent) => [
    `${indent}<DT><H3>${escapeHtml(board.title)}</H3>`,
    `${indent}<DL><p>`,
    ...(board.links || []).flatMap((link) => [
      `${indent}    <DT><A HREF="${escapeHtml(link.url)}"${link.tags?.length ? ` TAGS="${escapeHtml(link.tags.join(','))}"` : ''}>${escapeHtml(link.title)}</A>`,
      ...(link.note ? [`${indent}    <DD>${escapeHtml(link.note)}`] : []),
    ]),
    `${indent}</DL><p>`,
  ];
  const own = boards.filter((board) => board.isOwner);
  const shared = boards.filter((board) => !board.isOwner);
  return [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>LinkBoards</TITLE>',
    '<H1>LinkBoards</H1>',
    '<DL><p>',
    ...own.flatMap((board) => folder(board, '    ')),
    ...(shared.length ? ['    <DT><H3>Shared with me</H3>', '    <DL><p>', ...shared.flatMap((board) => folder(board, '        ')), '    </DL><p>'] : []),
    '</DL><p>',
    '',
  ].join('\n');
}

export function buildBackupJson(boards) {
  return JSON.stringify({
    app: 'LinkBoards',
    exportedAt: new Date().toISOString(),
    boards: boards.map((board) => ({
      title: board.title,
      owned: Boolean(board.isOwner),
      isPublic: Boolean(board.isPublic),
      links: (board.links || []).map(({ title, url, tags, note }) => ({ title, url, tags: tags || [], note: note || null })),
    })),
  }, null, 2);
}

export function downloadFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = Object.assign(document.createElement('a'), { href: url, download: name });
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
