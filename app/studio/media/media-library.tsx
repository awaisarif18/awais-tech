"use client";

import { Check, FolderInput, FolderPlus, GripVertical, LayoutGrid, List, Pencil, Trash2, Upload, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent } from "react";
import { LocalTime } from "../local-time";
import {
  createFolderAction, deleteFolderAction, deleteMediaAction, loadLibraryAction, moveMediaAction, renameFolderAction, renameManyAction,
  reorderFoldersAction, reorderMediaAction, saveMediaDetailsAction,
} from "./actions";
import type { LibraryData, LibraryItem } from "./library-types";
import { rememberFolder, uploadImage } from "./media-client";

export type PickerMode = { multiple: boolean; onPick: (items: LibraryItem[]) => void };

type View = "all" | "unsorted" | string;
type QueueItem = { key: string; name: string; status: "waiting" | "uploading" | "done" | "duplicate" | "failed"; message?: string };

const dragType = "application/x-studio-media";
const maxBatch = 100;
const maxBytes = 10 * 1024 * 1024;

const formatBytes = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export function MediaLibrary({ picker }: { picker?: PickerMode }) {
  const [data, setData] = useState<LibraryData | null>(null);
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "missing-alt" | "unused" | "mine">("all");
  const [sort, setSort] = useState<"newest" | "oldest" | "name" | "custom">("newest");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [fileDrag, setFileDrag] = useState(false);
  const [dropFolder, setDropFolder] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [edits, setEdits] = useState<Record<string, { name?: string; alt?: string }>>({});
  const [newFolder, setNewFolder] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ target: "folder" | "images"; value: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const result = await loadLibraryAction();
    if (result.ok) setData(result);
    else setNotice({ kind: "error", text: result.error });
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadLibraryAction().then((result) => {
      if (cancelled) return;
      if (result.ok) setData(result);
      else setNotice({ kind: "error", text: result.error });
    });
    return () => { cancelled = true; };
  }, []);

  const items = useMemo(() => data?.items ?? [], [data]);
  const folders = data?.folders ?? [];
  const permissions = data?.permissions;
  const currentFolder = view !== "all" && view !== "unsorted" ? folders.find((folder) => folder.id === view) ?? null : null;
  const uploadFolder = currentFolder?.id ?? null;
  const canReorderHere = Boolean(permissions?.reorder) && sort === "custom" && view !== "all";

  const visible = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = items.filter((item) => {
      if (view === "unsorted" && item.folderId) return false;
      if (view !== "all" && view !== "unsorted" && item.folderId !== view) return false;
      if (filter === "missing-alt" && item.alt.trim()) return false;
      if (filter === "unused" && item.usedIn.length) return false;
      if (filter === "mine" && !item.mine) return false;
      const haystack = `${item.name} ${item.alt} ${item.originalName}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
    const byNewest = (a: LibraryItem, b: LibraryItem) => b.createdAt.localeCompare(a.createdAt);
    return list.sort(
      sort === "oldest" ? (a, b) => -byNewest(a, b)
        : sort === "name" ? (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })
          : sort === "custom" ? (a, b) => a.position - b.position || byNewest(a, b)
            : byNewest,
    );
  }, [items, view, query, filter, sort]);

  const detail = detailId ? items.find((item) => item.id === detailId) ?? null : null;
  const selectedItems = items.filter((item) => selected.includes(item.id));
  const allEditable = selectedItems.every((item) => item.canEdit);
  const dirtyCount = Object.keys(edits).length;

  function say(kind: "ok" | "error", text: string) {
    setNotice({ kind, text });
  }

  function changeView(next: View) {
    setView(next);
    setSelected([]);
    setAnchor(null);
    if (next !== "all") rememberFolder(next === "unsorted" ? null : next);
  }

  /* Selection: click toggles, Shift-click selects a range. In single-pick mode only one stays selected. */
  function toggle(item: LibraryItem, index: number, event: MouseEvent) {
    if (picker && !picker.multiple) {
      setSelected([item.id]);
      return;
    }
    if (event.shiftKey && anchor !== null) {
      const [from, to] = anchor < index ? [anchor, index] : [index, anchor];
      const range = visible.slice(from, to + 1).map((entry) => entry.id);
      setSelected((current) => [...new Set([...current, ...range])]);
    } else {
      setSelected((current) => (current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]));
    }
    setAnchor(index);
  }

  /* Uploading: one file at a time, with a status for each. */
  async function upload(files: File[]) {
    const images = files.slice(0, maxBatch);
    if (files.length > maxBatch) say("error", `Only the first ${maxBatch} files will upload. Add the rest in another batch.`);
    const batch: QueueItem[] = images.map((file, index) => ({ key: `${Date.now()}-${index}`, name: file.name, status: "waiting" }));
    setQueue((current) => [...current.filter((entry) => entry.status === "uploading" || entry.status === "waiting"), ...batch]);
    rememberFolder(uploadFolder);
    let added = 0;
    for (const [index, file] of images.entries()) {
      const key = batch[index].key;
      const update = (patch: Partial<QueueItem>) => setQueue((current) => current.map((entry) => (entry.key === key ? { ...entry, ...patch } : entry)));
      if (file.size > maxBytes) {
        update({ status: "failed", message: "Larger than 10 MB" });
        continue;
      }
      if (/\.(heic|heif)$/i.test(file.name)) {
        update({ status: "failed", message: "HEIC can’t be read. Export it as JPG." });
        continue;
      }
      update({ status: "uploading" });
      try {
        const result = await uploadImage(file, { folderId: uploadFolder });
        update(result.duplicate
          ? { status: "duplicate", message: `Already in the library as “${result.name}”` }
          : { status: "done" });
        if (!result.duplicate) added += 1;
      } catch (error) {
        update({ status: "failed", message: error instanceof Error ? error.message : "Upload failed" });
      }
    }
    await load();
    if (added) say("ok", `${added} image${added === 1 ? "" : "s"} uploaded${currentFolder ? ` to ${currentFolder.name}` : ""}.`);
  }

  function onRootDragOver(event: DragEvent) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setFileDrag(true);
  }

  function onRootDrop(event: DragEvent) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setFileDrag(false);
    const files = [...event.dataTransfer.files].filter((file) => file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name));
    if (files.length) void upload(files);
  }

  /* Dragging images: onto a folder moves them; onto another image (custom order) reorders. */
  function onItemDragStart(event: DragEvent, item: LibraryItem) {
    const moving = selected.includes(item.id) ? selected : [item.id];
    event.dataTransfer.setData(dragType, JSON.stringify(moving));
    event.dataTransfer.effectAllowed = "move";
  }

  const draggedIds = (event: DragEvent): string[] => {
    try {
      return JSON.parse(event.dataTransfer.getData(dragType));
    } catch {
      return [];
    }
  };

  async function act<T extends { ok: boolean }>(work: () => Promise<T>, success?: (result: T) => string) {
    setBusy(true);
    const result = await work();
    setBusy(false);
    if (!result.ok) {
      say("error", (result as unknown as { error: string }).error);
      return null;
    }
    if (success) say("ok", success(result));
    await load();
    return result;
  }

  async function moveTo(ids: string[], folderId: string | null) {
    const name = folderId ? folders.find((folder) => folder.id === folderId)?.name : "Unsorted";
    await act(() => moveMediaAction(ids, folderId), () => `Moved ${ids.length} image${ids.length === 1 ? "" : "s"} to ${name}.`);
    setSelected([]);
  }

  async function onItemDrop(event: DragEvent, target: LibraryItem) {
    if (!canReorderHere || !event.dataTransfer.types.includes(dragType)) return;
    event.preventDefault();
    const moving = draggedIds(event);
    if (!moving.length || moving.includes(target.id)) return;
    const order = visible.map((item) => item.id).filter((id) => !moving.includes(id));
    order.splice(order.indexOf(target.id), 0, ...moving);
    setData((current) => current && { ...current, items: current.items.map((item) => (order.includes(item.id) ? { ...item, position: order.indexOf(item.id) + 1 } : item)) });
    await act(() => reorderMediaAction(order));
  }

  async function removeSelected(ids: string[]) {
    if (!window.confirm(`Delete ${ids.length} image${ids.length === 1 ? "" : "s"}? Images that a post uses are skipped. This can’t be undone here.`)) return;
    const result = await act(() => deleteMediaAction(ids));
    if (!result || !result.ok) return;
    const skipped = result.skipped.map((entry) => `“${entry.name}” (used in ${entry.usedIn.join(", ")})`).join("; ");
    say(result.skipped.length ? "error" : "ok", `Deleted ${result.deleted}.${skipped ? ` Kept because they’re in use: ${skipped}.` : ""}`);
    setSelected([]);
    setDetailId(null);
  }

  async function saveAll() {
    const updates = Object.entries(edits).map(([id, patch]) => ({ id, ...patch }));
    const result = await act(() => saveMediaDetailsAction(updates), (done) => `Saved ${done.ok ? done.saved : 0} image${updates.length === 1 ? "" : "s"}.`);
    if (result) setEdits({});
  }

  async function submitRename() {
    if (!renaming) return;
    const value = renaming.value.trim();
    if (renaming.target === "folder" && currentFolder) {
      if (await act(() => renameFolderAction(currentFolder.id, value), () => "Folder renamed.")) setRenaming(null);
    } else if (renaming.target === "images") {
      if (await act(() => renameManyAction(selected, value), (done) => `Renamed ${done.ok ? done.renamed : 0}.`)) setRenaming(null);
    }
  }

  async function addFolder() {
    const name = (newFolder ?? "").trim();
    if (!name) return setNewFolder(null);
    const result = await act(() => createFolderAction(name), () => `Folder “${name}” created.`);
    if (result?.ok) {
      setNewFolder(null);
      changeView(result.id);
    }
  }

  async function moveFolder(direction: -1 | 1) {
    if (!currentFolder) return;
    const order = folders.map((folder) => folder.id);
    const index = order.indexOf(currentFolder.id);
    const next = index + direction;
    if (next < 0 || next >= order.length) return;
    [order[index], order[next]] = [order[next], order[index]];
    await act(() => reorderFoldersAction(order));
  }

  async function removeFolder() {
    if (!currentFolder || !window.confirm(`Delete the folder “${currentFolder.name}”? Its ${currentFolder.count} image${currentFolder.count === 1 ? "" : "s"} move to Unsorted.`)) return;
    if (await act(() => deleteFolderAction(currentFolder.id), () => "Folder deleted. Its images are in Unsorted.")) changeView("all");
  }

  if (!data) return <p className="studio-hint ml-loading">{notice?.text ?? "Loading the library…"}</p>;

  const totalBytes = items.reduce((sum, item) => sum + item.bytes, 0);
  const folderButton = (id: View, label: string, count: number) => (
    <button
      type="button"
      key={id}
      className={`ml-folder${view === id ? " is-active" : ""}${dropFolder === id ? " is-drop" : ""}`}
      aria-current={view === id ? "true" : undefined}
      onClick={() => changeView(id)}
      onDragOver={(event) => {
        if (id === "all" || !event.dataTransfer.types.includes(dragType)) return;
        event.preventDefault();
        setDropFolder(id);
      }}
      onDragLeave={() => setDropFolder(null)}
      onDrop={(event) => {
        setDropFolder(null);
        if (id === "all" || !event.dataTransfer.types.includes(dragType)) return;
        event.preventDefault();
        void moveTo(draggedIds(event), id === "unsorted" ? null : id);
      }}
    >
      <span>{label}</span> <small>{count}</small>
    </button>
  );

  return (
    <div className={`ml${picker ? " ml--picker" : ""}${fileDrag ? " is-file-drag" : ""}`} onDragOver={onRootDragOver} onDragLeave={(event) => { if (event.currentTarget === event.target) setFileDrag(false); }} onDrop={onRootDrop}>
      <input ref={fileInput} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; if (files.length) void upload(files); }} />

      <nav className="ml-sidebar" aria-label="Folders">
        {folderButton("all", "All images", items.length)}
        {folderButton("unsorted", "Unsorted", data.unsorted)}
        <p className="ml-sidebar-title">Folders</p>
        {folders.map((folder) => folderButton(folder.id, folder.name, folder.count))}
        {folders.length === 0 && <p className="studio-hint ml-empty-folders">No folders yet.</p>}
        {permissions?.manageFolders && (newFolder === null ? (
          <button type="button" className="studio-button studio-button--ghost ml-new-folder" onClick={() => setNewFolder("")}><FolderPlus size={16} aria-hidden="true" /> New folder</button>
        ) : (
          <form className="ml-inline-form" onSubmit={(event) => { event.preventDefault(); void addFolder(); }}>
            <input type="text" autoFocus value={newFolder} maxLength={60} placeholder="Folder name" aria-label="New folder name" onChange={(event) => setNewFolder(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setNewFolder(null); }} />
            <button className="studio-button" disabled={busy}>Add</button>
          </form>
        ))}
        {!picker && <p className="studio-hint ml-total">{items.length} images · {formatBytes(totalBytes)}</p>}
      </nav>

      <section className="ml-main">
        <div className="ml-head">
          <div>
            <h2 className="ml-title">{view === "all" ? "All images" : view === "unsorted" ? "Unsorted" : currentFolder?.name}</h2>
            {currentFolder && permissions?.manageFolders && (
              <div className="ml-folder-tools">
                <button type="button" className="studio-button studio-button--ghost" onClick={() => setRenaming({ target: "folder", value: currentFolder.name })}><Pencil size={14} aria-hidden="true" /> Rename</button>
                <button type="button" className="studio-button studio-button--ghost" aria-label="Move folder up" onClick={() => void moveFolder(-1)}>↑</button>
                <button type="button" className="studio-button studio-button--ghost" aria-label="Move folder down" onClick={() => void moveFolder(1)}>↓</button>
                {permissions.deleteFolders && <button type="button" className="studio-button studio-button--ghost ml-danger" onClick={() => void removeFolder()}><Trash2 size={14} aria-hidden="true" /> Delete folder</button>}
              </div>
            )}
          </div>
          <button type="button" className="studio-button studio-button--primary" onClick={() => fileInput.current?.click()}>
            <Upload size={16} aria-hidden="true" /> Upload{currentFolder ? ` to ${currentFolder.name}` : ""}
          </button>
        </div>

        <div className="ml-toolbar">
          <input type="search" value={query} placeholder="Search names and alt text" aria-label="Search images" onChange={(event) => setQuery(event.target.value)} />
          <select value={filter} aria-label="Filter" onChange={(event) => setFilter(event.target.value as typeof filter)}>
            <option value="all">All</option>
            <option value="missing-alt">Missing alt text</option>
            <option value="unused">Not used anywhere</option>
            <option value="mine">Uploaded by me</option>
          </select>
          <select value={sort} aria-label="Sort" onChange={(event) => setSort(event.target.value as typeof sort)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name</option>
            <option value="custom">Custom order</option>
          </select>
          <div className="ml-layout" role="group" aria-label="View">
            <button type="button" aria-pressed={layout === "grid"} aria-label="Grid view" onClick={() => setLayout("grid")}><LayoutGrid size={16} /></button>
            <button type="button" aria-pressed={layout === "list"} aria-label="List view" onClick={() => setLayout("list")}><List size={16} /></button>
          </div>
        </div>

        {renaming && (
          <form className="ml-inline-form ml-rename" onSubmit={(event) => { event.preventDefault(); void submitRename(); }}>
            <label className="studio-field">
              <span>{renaming.target === "folder" ? "Folder name" : selected.length === 1 ? "New name" : `Base name for ${selected.length} images (numbered 1, 2, 3…)`}</span>
              <input type="text" autoFocus value={renaming.value} maxLength={renaming.target === "folder" ? 60 : 100} onChange={(event) => setRenaming({ ...renaming, value: event.target.value })} />
            </label>
            <button className="studio-button studio-button--primary" disabled={busy || !renaming.value.trim()}>Save</button>
            <button type="button" className="studio-button studio-button--ghost" onClick={() => setRenaming(null)}>Cancel</button>
          </form>
        )}

        {notice && (
          <p className={`studio-alert studio-alert--${notice.kind} ml-notice`} role="status">
            {notice.text} <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)}><X size={14} /></button>
          </p>
        )}

        {queue.length > 0 && (
          <div className="ml-queue" aria-live="polite">
            <div className="ml-queue-head">
              <strong>Uploads: {queue.filter((entry) => entry.status === "done").length} done, {queue.filter((entry) => entry.status === "duplicate").length} already there, {queue.filter((entry) => entry.status === "failed").length} failed{queue.some((entry) => entry.status === "waiting" || entry.status === "uploading") ? `, ${queue.filter((entry) => entry.status === "waiting" || entry.status === "uploading").length} to go` : ""}</strong>
              {!queue.some((entry) => entry.status === "waiting" || entry.status === "uploading") && <button type="button" className="studio-button studio-button--ghost" onClick={() => setQueue([])}>Clear</button>}
            </div>
            <ol>
              {queue.map((entry) => (
                <li key={entry.key} className={`ml-queue-item ml-queue-item--${entry.status}`}>
                  <span>{entry.name}</span>
                  <small>{{ waiting: "Waiting", uploading: "Uploading…", done: "Uploaded", duplicate: entry.message, failed: entry.message }[entry.status]}</small>
                </li>
              ))}
            </ol>
          </div>
        )}

        {selected.length > 0 && (
          <div className="ml-bulk" role="toolbar" aria-label="Selected images">
            <strong>{selected.length} selected</strong>
            {picker ? (
              <button type="button" className="studio-button studio-button--primary" onClick={() => picker.onPick(selected.flatMap((id) => items.filter((item) => item.id === id)))}>
                <Check size={16} aria-hidden="true" /> {picker.multiple ? `Insert ${selected.length}` : "Use this image"}
              </button>
            ) : null}
            {allEditable && (
              <>
                <label className="ml-move">
                  <FolderInput size={16} aria-hidden="true" />
                  <select value="" aria-label="Move selected to folder" onChange={(event) => { if (event.target.value) void moveTo(selected, event.target.value === "unsorted" ? null : event.target.value); }}>
                    <option value="">Move to…</option>
                    <option value="unsorted">Unsorted</option>
                    {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
                  </select>
                </label>
                <button type="button" className="studio-button" onClick={() => setRenaming({ target: "images", value: selectedItems[0]?.name ?? "" })}><Pencil size={14} aria-hidden="true" /> Rename</button>
              </>
            )}
            {!allEditable && <small className="studio-hint">Some selected images were uploaded by someone else, so you can only use them.</small>}
            {!picker && permissions?.deleteMedia && <button type="button" className="studio-button studio-button--danger" onClick={() => void removeSelected(selected)}><Trash2 size={14} aria-hidden="true" /> Delete</button>}
            <button type="button" className="studio-button studio-button--ghost" onClick={() => setSelected([])}>Clear</button>
          </div>
        )}

        {visible.length === 0 ? (
          <div className="ml-empty">
            <p>{items.length === 0 ? "No images yet." : "No images match."}</p>
            <p className="studio-hint">Drop images anywhere here, or use Upload. JPG, PNG, WebP, AVIF and GIF up to 10 MB each, {maxBatch} at a time.</p>
          </div>
        ) : layout === "grid" ? (
          <ul className="ml-grid">
            {visible.map((item, index) => {
              const isSelected = selected.includes(item.id);
              return (
                <li
                  key={item.id}
                  className={`ml-card${isSelected ? " is-selected" : ""}`}
                  draggable={item.canEdit || canReorderHere}
                  onDragStart={(event) => onItemDragStart(event, item)}
                  onDragOver={(event) => { if (canReorderHere && event.dataTransfer.types.includes(dragType)) event.preventDefault(); }}
                  onDrop={(event) => void onItemDrop(event, item)}
                >
                  <button
                    type="button"
                    className="ml-thumb"
                    aria-label={picker ? `Select ${item.name}` : `Open ${item.name}`}
                    onClick={(event) => (picker ? toggle(item, index, event) : setDetailId(item.id))}
                    onDoubleClick={() => picker?.onPick([item])}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- studio thumbnails */}
                    <img src={item.url} alt="" loading="lazy" />
                  </button>
                  <label className="ml-check" onClick={(event) => { event.preventDefault(); toggle(item, index, event); }}>
                    <input type="checkbox" checked={isSelected} readOnly aria-label={`Select ${item.name}`} />
                  </label>
                  {canReorderHere && <GripVertical className="ml-grip" size={16} aria-hidden="true" />}
                  <div className="ml-card-text">
                    <span className="ml-name" title={item.name}>{item.name}</span>
                    <span className="ml-badges">
                      {!item.alt.trim() && <span className="studio-badge studio-badge--review">No alt</span>}
                      {item.usedIn.length > 0 && <span className="studio-badge">Used {item.usedIn.length}</span>}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="ml-list-wrap">
            {dirtyCount > 0 && (
              <div className="ml-save-all">
                <span>{dirtyCount} image{dirtyCount === 1 ? "" : "s"} changed</span>
                <button type="button" className="studio-button studio-button--primary" disabled={busy} onClick={() => void saveAll()}>Save all</button>
                <button type="button" className="studio-button studio-button--ghost" onClick={() => setEdits({})}>Discard</button>
              </div>
            )}
            <table className="studio-table ml-list">
              <thead><tr><th><span className="visually-hidden">Select</span></th><th><span className="visually-hidden">Image</span></th><th>Name</th><th>Alt text</th><th>Folder</th></tr></thead>
              <tbody>
                {visible.map((item, index) => {
                  const edit = edits[item.id] ?? {};
                  const setEdit = (patch: { name?: string; alt?: string }) => setEdits((current) => ({ ...current, [item.id]: { ...current[item.id], ...patch } }));
                  return (
                    <tr key={item.id} className={selected.includes(item.id) ? "is-selected" : undefined}>
                      <td><input type="checkbox" checked={selected.includes(item.id)} aria-label={`Select ${item.name}`} onClick={(event) => toggle(item, index, event)} readOnly /></td>
                      {/* eslint-disable-next-line @next/next/no-img-element -- studio thumbnails */}
                      <td><button type="button" className="ml-list-thumb" onClick={(event) => (picker ? toggle(item, index, event) : setDetailId(item.id))} aria-label={`Open ${item.name}`}><img src={item.url} alt="" loading="lazy" /></button></td>
                      <td><input type="text" value={edit.name ?? item.name} maxLength={120} disabled={!item.canEdit} aria-label={`Name of ${item.name}`} onChange={(event) => setEdit({ name: event.target.value })} /></td>
                      <td><input type="text" value={edit.alt ?? item.alt} maxLength={300} disabled={!item.canEdit} placeholder="Describe what the image shows" aria-label={`Alt text for ${item.name}`} onChange={(event) => setEdit({ alt: event.target.value })} /></td>
                      <td className="studio-hint">{folders.find((folder) => folder.id === item.folderId)?.name ?? "Unsorted"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {fileDrag && <div className="ml-drop-hint" aria-hidden="true">Drop to upload{currentFolder ? ` to ${currentFolder.name}` : ""}</div>}
      </section>

      {!picker && detail && (
        <MediaDetails
          key={detail.id}
          item={detail}
          folders={folders}
          canDelete={Boolean(permissions?.deleteMedia)}
          busy={busy}
          onClose={() => setDetailId(null)}
          onSave={(patch) => act(() => saveMediaDetailsAction([{ id: detail.id, ...patch }]), () => "Saved.")}
          onMove={(folderId) => moveTo([detail.id], folderId)}
          onDelete={() => removeSelected([detail.id])}
        />
      )}
    </div>
  );
}

function MediaDetails({ item, folders, canDelete, busy, onClose, onSave, onMove, onDelete }: {
  item: LibraryItem;
  folders: { id: string; name: string }[];
  canDelete: boolean;
  busy: boolean;
  onClose: () => void;
  onSave: (patch: { name: string; alt: string }) => Promise<unknown>;
  onMove: (folderId: string | null) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
}) {
  const [name, setName] = useState(item.name);
  const [alt, setAlt] = useState(item.alt);
  const [copied, setCopied] = useState(false);
  const changed = name !== item.name || alt !== item.alt;

  return (
    <aside className="ml-details" aria-label={`Details for ${item.name}`}>
      <div className="ml-details-head">
        <strong>Image details</strong>
        <button type="button" className="studio-button studio-button--ghost" aria-label="Close details" onClick={onClose}><X size={16} /></button>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- studio preview */}
      <img className="ml-details-preview" src={item.url} alt={item.alt} />
      <form className="ml-details-form" onSubmit={(event) => { event.preventDefault(); void onSave({ name, alt }); }}>
        <label className="studio-field"><span>Name</span><input type="text" value={name} maxLength={120} disabled={!item.canEdit} onChange={(event) => setName(event.target.value)} /></label>
        <label className="studio-field">
          <span>Alt text {!alt.trim() && <span className="studio-badge studio-badge--review">Missing</span>}</span>
          <textarea rows={3} value={alt} maxLength={300} disabled={!item.canEdit} placeholder="Describe what the image shows" onChange={(event) => setAlt(event.target.value)} />
        </label>
        {item.canEdit && <button className="studio-button studio-button--primary" disabled={busy || !changed}>Save</button>}
      </form>
      <label className="studio-field">
        <span>Folder</span>
        <select value={item.folderId ?? ""} disabled={!item.canEdit} onChange={(event) => void onMove(event.target.value || null)}>
          <option value="">Unsorted</option>
          {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
        </select>
      </label>
      {!item.canEdit && <p className="studio-hint">Uploaded by someone else, so you can use it but not change it.</p>}
      <dl className="ml-facts">
        <dt>Original file</dt><dd>{item.originalName || "Unknown"}</dd>
        <dt>Size</dt><dd>{item.width}×{item.height} · {formatBytes(item.bytes)}</dd>
        <dt>Uploaded</dt><dd><LocalTime iso={item.createdAt} />{item.uploaderName && ` by ${item.uploaderName}`}</dd>
        <dt>Used in</dt>
        <dd>{item.usedIn.length ? <ul>{item.usedIn.map((use) => <li key={use.label}><a href={use.href}>{use.label}</a></li>)}</ul> : "Nothing yet"}</dd>
      </dl>
      <div className="studio-toolbar-row">
        <button type="button" className="studio-button" onClick={async () => { await navigator.clipboard.writeText(new URL(item.url, window.location.origin).toString()); setCopied(true); }}>{copied ? "Copied" : "Copy URL"}</button>
        {canDelete && (
          <button type="button" className="studio-button studio-button--danger" disabled={busy || item.usedIn.length > 0} title={item.usedIn.length ? "Remove it from the posts first" : undefined} onClick={() => void onDelete()}>
            <Trash2 size={14} aria-hidden="true" /> Delete
          </button>
        )}
      </div>
      {canDelete && item.usedIn.length > 0 && <p className="studio-hint">In use, so it can’t be deleted. Remove it from the posts above first.</p>}
    </aside>
  );
}

/** The library in a modal window, for choosing images in the editor, the cover and the profile photo. */
export function MediaPicker({ open, title, multiple, onClose, onPick }: { open: boolean; title: string; multiple: boolean; onClose: () => void; onPick: (items: LibraryItem[]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  return (
    <dialog ref={dialog} className="ml-dialog" onClose={onClose} aria-label={title}>
      <div className="ml-dialog-head">
        <h2>{title}</h2>
        <button type="button" className="studio-button studio-button--ghost" aria-label="Close" onClick={onClose}><X size={18} /></button>
      </div>
      {open && <MediaLibrary picker={{ multiple, onPick: (items) => { onPick(items); onClose(); } }} />}
    </dialog>
  );
}
