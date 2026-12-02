import { useState } from "react";
import Modal from "./Modal.jsx";
import { apiFetch } from "../firebase";
import { planImport } from "../utils/bookmarks";
import { groupFoldersByType } from "../utils/categories";

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Preview of a bookmarks import: pick folders, see what merges and what's skipped, then add it all.
export default function ImportBookmarksDialog({ folders, boards, onClose }) {
  const [selected, setSelected] = useState(() => new Set(folders.map((_, index) => index)));
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [sortByType, setSortByType] = useState(true);
  const [progress, setProgress] = useState(null); // { done, total } while running
  const [result, setResult] = useState(null); // { ok, failures: [{ title, reason }] } when finished

  const chosen = folders.filter((_, index) => selected.has(index));
  const grouped = groupFoldersByType(chosen, boards.filter((board) => board.isOwner));
  const plan = planImport(sortByType ? grouped.folders : chosen, boards, { skipDuplicates });
  const newBoards = plan.items.filter((item) => item.kind === "new");
  const merges = plan.items.filter((item) => item.kind === "merge");
  const linkCount = plan.items.reduce((total, item) => total + item.links.length, 0);
  const running = progress !== null && result === null;

  const toggle = (index) => setSelected((current) => {
    const next = new Set(current);
    if (next.has(index)) next.delete(index); else next.add(index);
    return next;
  });

  const runImport = async () => {
    const failures = [];
    setProgress({ done: 0, total: plan.items.length });
    // One at a time: keeps well under the API rate limit and lets each board fail on its own.
    for (const [index, item] of plan.items.entries()) {
      try {
        const response = item.kind === "new"
          ? await apiFetch("/api/boards", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: item.title, links: item.links }) })
          : await apiFetch(`/api/boards/${item.boardId}/links/bulk`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ links: item.links }) });
        if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || `HTTP ${response.status}`);
      } catch (error) {
        failures.push({ title: item.title, reason: error.message });
      }
      setProgress({ done: index + 1, total: plan.items.length });
    }
    setResult({ ok: plan.items.length - failures.length, failures });
  };

  return (
    <Modal onClose={onClose} dismissible={!running} labelledBy="import-title" className="max-w-lg">
      <div className="flex flex-col gap-4">
        <h1 id="import-title" className="text-lg font-bold">Import bookmarks</h1>

        {result ? (
          <>
            <p role="status" className="text-base-content">
              {result.failures.length === 0
                ? `Done. ${plural(linkCount, "link")} imported.`
                : `${plural(result.ok, "board")} imported, ${result.failures.length} failed.`}
            </p>
            {result.failures.length > 0 && (
              <ul className="list-disc pl-5 text-sm text-error">
                {result.failures.map((failure) => <li key={failure.title}>{failure.title}: {failure.reason}</li>)}
              </ul>
            )}
            <div className="flex justify-end">
              <button type="button" className="btn btn-primary" onClick={onClose}>Close</button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-slate">Importing only adds boards and links. Nothing you already have is changed or removed. Works with bookmark files from Chrome, Edge, Brave and Firefox.</p>

            <fieldset disabled={running}>
              <legend className="mb-2 text-sm font-semibold">Folders found ({folders.length})</legend>
              <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto rounded-lg border border-hairline p-2">
                {folders.map((folder, index) => (
                  <li key={index}>
                    <label className="flex cursor-pointer items-center gap-3 rounded px-2 py-1.5 hover:bg-surface">
                      <input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={selected.has(index)} onChange={() => toggle(index)} />
                      <span className="min-w-0 flex-1 truncate">{folder.title}</span>
                      <span className="shrink-0 text-sm tabular-nums text-steel">{plural(folder.links.length, "link")}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <label className="mt-3 flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="checkbox checkbox-sm checkbox-primary mt-0.5" checked={sortByType} onChange={(event) => setSortByType(event.target.checked)} />
                <span>
                  Sort links into boards by type
                  <span className="block text-sm text-steel">
                    {grouped.sorted === 0
                      ? 'No well-known sites found; links stay in their folders.'
                      : `Recognised: ${grouped.counts.map(({ title, count }) => `${count} ${title}`).join(', ')}. Others stay in their folders.`}
                  </span>
                </span>
              </label>
              <label className="mt-3 flex cursor-pointer items-center gap-3">
                <input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={skipDuplicates} onChange={(event) => setSkipDuplicates(event.target.checked)} />
                <span>Skip links you already have{skipDuplicates && plan.duplicates > 0 ? ` (${plan.duplicates} found)` : ""}</span>
              </label>
            </fieldset>

            <div className="rounded-lg bg-surface px-4 py-3 text-sm" aria-live="polite">
              <p className="font-semibold text-base-content">
                {plan.items.length === 0
                  ? "Nothing new to import."
                  : `${plural(linkCount, "link")}: ${plural(newBoards.length, "new board")}${merges.length ? `, ${merges.length} existing ${merges.length === 1 ? "board" : "boards"} topped up` : ""}.`}
              </p>
              {merges.map((item) => (
                <p key={item.boardId} className="text-slate">{item.title} → adds {plural(item.links.length, "new link")} to your existing board</p>
              ))}
              {!skipDuplicates && plan.duplicates > 0 && <p className="text-slate">{plural(plan.duplicates, "repeated link")} in the same folder skipped.</p>}
              {plan.invalid > 0 && <p className="text-slate">{plural(plan.invalid, "non-web link")} skipped (like chrome:// or bookmarklets).</p>}
              {plan.overLimit > 0 && <p className="text-warning">{plural(plan.overLimit, "link")} won’t fit: you can have at most 100 boards.</p>}
            </div>

            {running && (
              <div role="status">
                <p className="mb-1 text-sm text-slate">Importing {progress.done} of {progress.total}…</p>
                <progress className="progress progress-primary w-full" value={progress.done} max={progress.total} />
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn btn-ghost" onClick={onClose} disabled={running}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={runImport} disabled={running || plan.items.length === 0}>
                {running ? "Importing…" : "Import"}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
