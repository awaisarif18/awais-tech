"use client";

import type { JSONContent } from "@tiptap/core";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { analyseContent, slugify } from "../../../lib/blog/content";
import { runSeoChecks } from "../../../lib/blog/seo";
import type { SendView } from "../../../lib/newsletter-send";
import { LocalTime } from "../../local-time";
import type { LibraryItem as PickedImage } from "../../media/library-types";
import { importReportKey } from "../../import-markdown";
import { lastUsedFolder, uploadImage } from "../../media/media-client";
import { MediaPicker } from "../../media/media-library";
import { setMediaAlt } from "../../media/actions";
import { changeStatusAction, convertMarkdownAction, deletePostAction, publishPostAction, restoreRevisionAction, savePostAction } from "../actions";
import { editorExtensions } from "./editor-extensions";
import { ArchivePanel } from "./archive-panel";
import { AuthorsField, type AuthorOption } from "./authors-field";
import { SelectionMenu } from "./bubble-menu";
import { PagesField } from "./pages-field";
import { HistoryPanel } from "./history-panel";
import { NewsletterPanel } from "./newsletter-panel";
import { internalLinksListId, replaceImageEvent } from "./node-views";
import { SeoPanel } from "./seo-panel";
import { Toolbar } from "./toolbar";

export type EditorFields = {
  title: string;
  slug: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  canonicalUrl: string;
  noindex: boolean;
  coverMediaId: string | null;
  tags: string;
  authorIds: string[];
  nextPostId: string | null;
  showOn: string[];
};

type Initial = Omit<EditorFields, "tags"> & {
  id: string;
  version: number;
  status: "draft" | "review" | "published" | "archived";
  publishedAt: string | null;
  contentJson: JSONContent;
  tags: string[];
  authorName: string;
  source: string;
  hasPending: boolean;
  archivedToId: string | null;
};

type Review = { id: string; action: "submitted" | "withdrawn" | "changes_requested" | "published"; note: string; createdAt: string; userName: string | null };
type Change = "submit" | "withdraw" | "request_changes" | "unpublish" | "archive" | "restore";

const reviewLabels: Record<Review["action"], string> = {
  submitted: "Submitted for review",
  withdrawn: "Withdrawn",
  changes_requested: "Changes requested",
  published: "Published",
};

const reviewActions = { submit: "submitted", withdraw: "withdrawn", request_changes: "changes_requested" } as const;

type LibraryItem = { id: string; url: string; alt: string; width: number; height: number };
type SaveState = "saved" | "dirty" | "saving" | "error";

const snapshot = (value: { fields: EditorFields; doc: JSONContent }) => JSON.stringify(value);

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function PostEditor({ initial, canPublish, library: initialLibrary, internalLinks, authorOptions, reviews: initialReviews, livePosts, newsletter }: {
  initial: Initial;
  canPublish: boolean;
  library: LibraryItem[];
  internalLinks: { href: string; label: string }[];
  authorOptions: AuthorOption[];
  reviews: Review[];
  livePosts: { id: string; title: string }[];
  newsletter: { enabled: boolean; sends: SendView[] };
}) {
  const [fields, setFields] = useState<EditorFields>({ ...initial, tags: initial.tags.join(", ") });
  const [doc, setDoc] = useState<JSONContent>(initial.contentJson);
  const [status, setStatus] = useState(initial.status);
  const [publishedAt, setPublishedAt] = useState(initial.publishedAt);
  const [library, setLibrary] = useState(initialLibrary);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [tab, setTab] = useState<"post" | "seo" | "history">("post");
  const [reviews, setReviews] = useState(initialReviews);
  const [note, setNote] = useState("");
  const [schedule, setSchedule] = useState(toLocalInput(initial.publishedAt && new Date(initial.publishedAt) > new Date() ? initial.publishedAt : null));
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(initial.hasPending);
  const [archivedTo, setArchivedTo] = useState(initial.archivedToId);

  const version = useRef(initial.version);
  const latest = useRef({ fields, doc });
  // The slug follows the title until it is edited by hand or the post has been published.
  const slugTouched = useRef(Boolean(initial.publishedAt) || (initial.title.trim() !== "" && initial.slug !== slugify(initial.title)));
  const saving = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [picker, setPicker] = useState<"body" | "cover" | "replace" | null>(null);
  const replacePos = useRef<number | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteBusy, setPasteBusy] = useState(false);
  const pasteDialog = useRef<HTMLDialogElement>(null);
  const [reportDismissed, setReportDismissed] = useState(false);
  // The report from "Import Markdown", shown once at the top of the new draft.
  const importReportText = useSyncExternalStore(
    () => () => {},
    () => window.sessionStorage.getItem(importReportKey(initial.id)),
    () => null,
  );
  const savedSnapshot = useRef(snapshot({ fields, doc }));

  useEffect(() => {
    latest.current = { fields, doc };
  }, [fields, doc]);

  const save = useCallback(async (): Promise<boolean> => {
    if (saving.current) await saving.current;
    if (timer.current) clearTimeout(timer.current);
    const run = (async () => {
      setSaveState("saving");
      const { fields, doc } = latest.current;
      const sent = snapshot({ fields, doc });
      const result = await savePostAction(initial.id, version.current, {
        ...fields,
        tags: fields.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        // ProseMirror attrs have no prototype, which Server Actions reject. Send a plain copy.
        contentJson: JSON.parse(JSON.stringify(doc)),
      });
      if (!result.ok) {
        setSaveState("error");
        setMessage({ kind: "error", text: result.error });
        return false;
      }
      version.current = result.version;
      setPending(result.pending);
      if (result.slug !== latest.current.fields.slug) setFields((current) => ({ ...current, slug: result.slug }));
      savedSnapshot.current = sent;
      setSaveState(snapshot(latest.current) === sent ? "saved" : "dirty");
      setMessage((current) => (current?.kind === "error" ? null : current));
      return true;
    })();
    saving.current = run;
    const ok = await run;
    saving.current = null;
    return ok;
  }, [initial.id]);

  // Writers can't change a post while it waits for review or is live. Nobody edits an archived one.
  const locked = status === "archived" || (!canPublish && (status === "review" || status === "published"));

  // Autosave a moment after typing stops.
  useEffect(() => {
    if (locked || snapshot({ fields, doc }) === savedSnapshot.current) return;
    setSaveState("dirty");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), 1500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [fields, doc, save, locked]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (saveState !== "saved") event.preventDefault();
    };
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!locked) void save();
      }
    };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("keydown", shortcut);
    };
  }, [saveState, save, locked]);

  const insertFiles = useCallback(async (editor: Editor, files: File[], position?: number) => {
    const images = files.filter((file) => file.type.startsWith("image/"));
    if (!images.length) return false;
    setMessage({ kind: "ok", text: `Uploading ${images.length} image${images.length > 1 ? "s" : ""}…` });
    try {
      for (const file of images) {
        const item = await uploadImage(file);
        setLibrary((current) => (current.some((entry) => entry.id === item.id) ? current : [item, ...current]));
        const content = { type: "image", attrs: { src: item.url, alt: "", width: item.width, height: item.height } };
        if (position === undefined) editor.chain().focus().insertContent(content).run();
        else editor.chain().focus().insertContentAt(position, content).run();
      }
      setMessage({ kind: "ok", text: "Image added and saved to the media library. Check its alt text below the image." });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Upload failed." });
    }
    return true;
  }, []);

  const editorRef = useRef<Editor | null>(null);
  const editor = useEditor({
    extensions: useMemo(() => editorExtensions(), []),
    content: initial.contentJson,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "ed-content post-body", "aria-label": "Post content" },
      handlePaste: (_view, event) => {
        const files = [...(event.clipboardData?.files ?? [])];
        if (!files.some((file) => file.type.startsWith("image/")) || !editorRef.current) return false;
        void insertFiles(editorRef.current, files);
        return true;
      },
      handleDrop: (view, event) => {
        const files = [...(event.dataTransfer?.files ?? [])];
        if (!files.some((file) => file.type.startsWith("image/")) || !editorRef.current) return false;
        const position = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        event.preventDefault();
        void insertFiles(editorRef.current, files, position);
        return true;
      },
    },
    onUpdate: ({ editor }) => setDoc(editor.getJSON()),
  });
  useEffect(() => {
    editorRef.current = editor;
    // Lets local browser tests drive the editor. Never shipped to production.
    if (process.env.NODE_ENV === "development") (window as unknown as { __studioEditor?: Editor | null }).__studioEditor = editor;
  }, [editor]);
  useEffect(() => {
    editor?.setEditable(!locked);
  }, [editor, locked]);
  useEffect(() => {
    const open = (event: Event) => {
      replacePos.current = (event as CustomEvent<{ pos: number }>).detail.pos;
      setPicker("replace");
    };
    window.addEventListener(replaceImageEvent, open);
    return () => window.removeEventListener(replaceImageEvent, open);
  }, []);
  useEffect(() => {
    if (pasteOpen && !pasteDialog.current?.open) pasteDialog.current?.showModal();
    if (!pasteOpen && pasteDialog.current?.open) pasteDialog.current.close();
  }, [pasteOpen]);

  async function pasteMarkdown() {
    if (!editor || !pasteText.trim()) return;
    setPasteBusy(true);
    const result = await convertMarkdownAction(pasteText, lastUsedFolder());
    setPasteBusy(false);
    if (!result.ok) return setMessage({ kind: "error", text: result.error });
    editor.chain().focus().insertContent(result.content).run();
    const { report } = result;
    const parts = [`Added ${report.words} words`];
    if (report.imagesAdded) parts.push(`${report.imagesAdded} new image${report.imagesAdded === 1 ? "" : "s"} in the library`);
    if (report.missingImages.length) parts.push(`${report.missingImages.length} missing image${report.missingImages.length === 1 ? "" : "s"} to replace`);
    if (report.htmlRemoved) parts.push(`${report.htmlRemoved} HTML part${report.htmlRemoved === 1 ? "" : "s"} removed`);
    setMessage({ kind: report.missingImages.length ? "error" : "ok", text: `${parts.join(", ")}.` });
    setPasteText("");
    setPasteOpen(false);
  }

  const set = useCallback((patch: Partial<EditorFields>) => {
    setFields((current) => {
      const next = { ...current, ...patch };
      if (patch.slug !== undefined) slugTouched.current = true;
      if (patch.title !== undefined && !slugTouched.current) next.slug = slugify(patch.title) || current.slug;
      return next;
    });
  }, []);

  const stats = useMemo(() => analyseContent(doc), [doc]);
  const coverAlt = library.find((item) => item.id === fields.coverMediaId)?.alt ?? "";
  const checks = useMemo(() => runSeoChecks({ ...fields, coverAlt, contentJson: doc }, stats), [fields, coverAlt, doc, stats]);
  const blocking = checks.filter((check) => check.blocking);
  const live = status === "published" && publishedAt && new Date(publishedAt) <= new Date();
  const scheduled = status === "published" && publishedAt && new Date(publishedAt) > new Date();
  const cover = library.find((item) => item.id === fields.coverMediaId);
  const wasLive = Boolean(publishedAt && new Date(publishedAt) <= new Date());
  // Once readers have seen a post, only editors can restore or delete it.
  const canRetire = canPublish || !wasLive;

  async function withSaved<T>(work: () => Promise<T>) {
    setBusy(true);
    setMessage(null);
    const ok = saveState === "saved" ? true : await save();
    const result = ok ? await work() : null;
    setBusy(false);
    return result;
  }

  async function publish(when: string | null) {
    await withSaved(async () => {
      const result = await publishPostAction(initial.id, version.current, when ? new Date(when).toISOString() : null);
      if (!result.ok) return setMessage({ kind: "error", text: result.error });
      version.current = result.version;
      setStatus("published");
      setPending(false);
      setPublishedAt(result.publishedAt);
      const future = new Date(result.publishedAt) > new Date();
      setMessage({ kind: "ok", text: future ? `Scheduled for ${new Date(result.publishedAt).toLocaleString()}.` : "Published. It’s live on the blog now." });
    });
  }

  async function changeStatus(change: Change, target: string | null = null) {
    if (change === "request_changes" && !note.trim()) return setMessage({ kind: "error", text: "Write a note saying what needs to change." });
    await withSaved(async () => {
      const result = await changeStatusAction(initial.id, version.current, change, note, target);
      if (!result.ok) return setMessage({ kind: "error", text: result.error });
      version.current = result.version;
      setPending(false);
      setStatus(result.status);
      setArchivedTo(change === "archive" ? target : null);
      if (scheduled && result.status !== "review") setPublishedAt(null);
      const action = change in reviewActions ? reviewActions[change as keyof typeof reviewActions] : null;
      if (action) {
        setReviews((current) => [...current, { id: crypto.randomUUID(), action, note: note.trim(), createdAt: new Date().toISOString(), userName: "You" }]);
      }
      setNote("");
      setMessage({
        kind: "ok",
        text: {
          submit: "Sent for review. An editor will publish it or send it back with notes.",
          withdraw: "Withdrawn from review. You can edit it again.",
          request_changes: "Sent back to the writer with your note.",
          unpublish: "Moved back to draft. It’s no longer on the blog.",
          archive: target ? "Archived. Visitors now go to the post you picked." : "Archived. You can restore it any time.",
          restore: "Restored to draft. Publish it when it’s ready.",
        }[change],
      });
    });
  }

  async function restore(revisionId: string) {
    const ok = saveState === "saved" ? true : await save();
    if (!ok) return "Save your current changes first.";
    const result = await restoreRevisionAction(initial.id, version.current, revisionId);
    if (!result.ok) return result.error;
    window.location.reload();
    return null;
  }

  const authorNames = (ids: string[] | undefined) => (ids ?? []).map((id) => authorOptions.find((option) => option.id === id)?.name ?? "Removed author").join(", ");
  const lastReview = reviews.at(-1);

  async function remove() {
    if (!window.confirm("Delete this post permanently? This can’t be undone.")) return;
    const result = await deletePostAction(initial.id);
    if (result && !result.ok) setMessage({ kind: "error", text: result.error });
  }

  const saveLabel = { saved: "All changes saved", dirty: "Unsaved changes", saving: "Saving…", error: "Not saved" }[saveState];

  return (
    <div className="ed-layout">
      <dialog ref={pasteDialog} className="import-dialog ed-paste-dialog" onClose={() => setPasteOpen(false)} aria-labelledby="paste-md-title">
        <form className="import-form" onSubmit={(event) => { event.preventDefault(); void pasteMarkdown(); }}>
          <h2 id="paste-md-title">Paste Markdown</h2>
          <p className="studio-hint">It goes in at the cursor. Headings, lists, tables, images, YouTube links and <code>&gt; [!NOTE]</code> callouts convert. Images from web addresses are saved to the media library.</p>
          <textarea value={pasteText} onChange={(event) => setPasteText(event.target.value)} aria-label="Markdown to paste" placeholder="## A heading&#10;&#10;Some **bold** text." />
          <div className="studio-toolbar-row">
            <button className="studio-button studio-button--primary" disabled={pasteBusy || !pasteText.trim()}>{pasteBusy ? "Converting…" : "Insert"}</button>
            <button type="button" className="studio-button studio-button--ghost" onClick={() => setPasteOpen(false)}>Cancel</button>
          </div>
        </form>
      </dialog>
      <datalist id={internalLinksListId}>
        {internalLinks.map((link) => <option key={link.href} value={link.href}>{link.label}</option>)}
      </datalist>
      <MediaPicker
        open={picker !== null}
        title={picker === "cover" ? "Choose a cover image" : picker === "replace" ? "Choose the missing image" : "Insert images"}
        multiple={picker === "body"}
        onClose={() => setPicker(null)}
        onPick={(items: PickedImage[]) => {
          setLibrary((current) => [...items.filter((item) => !current.some((entry) => entry.id === item.id)), ...current]);
          if (picker === "cover") return set({ coverMediaId: items[0]?.id ?? null });
          if (picker === "replace") {
            const item = items[0];
            const pos = replacePos.current;
            if (!editor || !item || pos === null) return;
            editor.chain().focus().command(({ tr }) => {
              const node = tr.doc.nodeAt(pos);
              if (node?.type.name !== "image") return false;
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, src: item.url, width: item.width, height: item.height, alt: node.attrs.alt || item.alt, missing: null });
              return true;
            }).run();
            return setMessage({ kind: "ok", text: "Image replaced." });
          }
          if (!editor || !items.length) return;
          editor.chain().focus().insertContent(items.map((item) => ({ type: "image", attrs: { src: item.url, alt: item.alt, width: item.width, height: item.height } }))).run();
          const missing = items.filter((item) => !item.alt.trim()).length;
          setMessage({ kind: "ok", text: missing ? `Added ${items.length}. ${missing} still need${missing === 1 ? "s" : ""} alt text below the image.` : `Added ${items.length} image${items.length === 1 ? "" : "s"}.` });
        }}
      />

      <div className="ed-main">
        <div className="ed-statusbar">
          <Link href="/studio" className="studio-button studio-button--ghost">← Posts</Link>
          <span className={`ed-save ed-save--${saveState}`} role="status">{saveLabel}</span>
          {saveState === "error" && <button type="button" className="studio-button" onClick={() => void save()}>Retry save</button>}
          <a href={`/studio/posts/${initial.id}/export`} className="studio-button studio-button--ghost" download onClick={() => void save()}>Download .md</a>
          <Link href={`/studio/posts/${initial.id}/preview`} target="_blank" className="studio-button" onClick={() => void save()}>Preview</Link>
        </div>
        {message && <p className={`studio-alert studio-alert--${message.kind}`} role="status">{message.text}</p>}
        {importReportText && !reportDismissed && <ImportReportBanner text={importReportText} onDismiss={() => { window.sessionStorage.removeItem(importReportKey(initial.id)); setReportDismissed(true); }} />}
        {locked && (
          <p className="studio-alert ed-banner">
            {status === "archived" ? "This post is archived, so it’s read-only. Restore it to draft to edit or publish it." : status === "review" ? "This post is waiting for review, so it’s read-only. Withdraw it from review to keep editing." : "This post is live. Ask an editor if it needs changes."}
          </p>
        )}
        {!canPublish && status === "draft" && lastReview?.action === "changes_requested" && (
          <div className="studio-alert ed-banner">
            <strong>Changes requested by {lastReview.userName ?? "an editor"}</strong>
            <p style={{ whiteSpace: "pre-wrap" }}>{lastReview.note}</p>
          </div>
        )}
        <textarea
          className="ed-title"
          rows={1}
          value={fields.title}
          maxLength={200}
          placeholder="Post title"
          aria-label="Post title"
          readOnly={locked}
          onChange={(event) => set({ title: event.target.value.replace(/\n/g, " ") })}
        />
        {editor && !locked && <Toolbar editor={editor} onPickImage={() => setPicker("body")} onPasteMarkdown={() => setPasteOpen(true)} />}
        {editor && !locked && <SelectionMenu editor={editor} />}
        <EditorContent editor={editor} />
      </div>

      <aside className="ed-side" aria-label="Post settings">
        <div className="ed-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "post"} onClick={() => setTab("post")}>Post</button>
          <button type="button" role="tab" aria-selected={tab === "seo"} onClick={() => setTab("seo")}>
            SEO {blocking.length > 0 && <span className="studio-badge studio-badge--review">{blocking.length}</span>}
          </button>
          <button type="button" role="tab" aria-selected={tab === "history"} onClick={() => setTab("history")}>History</button>
        </div>

        {tab === "history" ? (
          <HistoryPanel
            postId={initial.id}
            current={{ ...fields, tags: fields.tags.split(",").map((tag) => tag.trim()).filter(Boolean), contentJson: doc }}
            authorNames={authorNames}
            canRestore={!locked}
            onRestore={restore}
          />
        ) : tab === "seo" ? (
          <fieldset disabled={locked} className="ed-fieldset">
            <SeoPanel fields={fields} set={set} checks={checks} stats={stats} coverUrl={cover?.url ?? null} />
          </fieldset>
        ) : (
          <div className="ed-panel">
            <section className="ed-publish">
              <p>
                <span className={`studio-badge studio-badge--${scheduled ? "scheduled" : status}`}>{scheduled ? "scheduled" : status}</span>{" "}
                {live && publishedAt && <span className="studio-hint">since <LocalTime iso={publishedAt} dateOnly /></span>}
                {scheduled && publishedAt && <span className="studio-hint">for <LocalTime iso={publishedAt} /></span>}
              </p>
              {live && pending && <p className="studio-alert studio-alert--ok" style={{ color: "var(--studio-warn)", borderColor: "#5a4a22", background: "#211d13" }}>You have changes that aren’t live yet. Click “Update live post” to publish them.</p>}
              <p className="studio-hint">Written by {initial.authorName}{initial.source !== "manual" && ` · created by ${initial.source}`}</p>

              {status === "archived" ? (
                <>
                  {canRetire && <button type="button" className="studio-button studio-button--primary" disabled={busy} onClick={() => void changeStatus("restore")}>Restore to draft</button>}
                  {canPublish && <ArchivePanel key={archivedTo ?? ""} archived wasLive={wasLive} livePosts={livePosts} initialTarget={archivedTo} busy={busy} onArchive={(target) => void changeStatus("archive", target)} />}
                </>
              ) : canPublish ? (
                <>
                  <button type="button" className="studio-button studio-button--primary" disabled={busy || blocking.length > 0} onClick={() => void publish(null)}>
                    {live ? (pending ? "Update live post" : "Republish") : "Publish now"}
                  </button>
                  {blocking.length > 0 && <small className="studio-hint">Fix {blocking.length} SEO {blocking.length === 1 ? "problem" : "problems"} first (see the SEO tab).</small>}
                  <label className="studio-field">
                    <span>Or schedule</span>
                    <input type="datetime-local" value={schedule} onChange={(event) => setSchedule(event.target.value)} />
                  </label>
                  <button type="button" className="studio-button" disabled={busy || !schedule || blocking.length > 0} onClick={() => void publish(schedule)}>Schedule</button>
                  {status === "published" && <button type="button" className="studio-button" disabled={busy} onClick={() => void changeStatus("unpublish")}>Unpublish</button>}
                  {status === "review" && (
                    <div className="ed-review-box">
                      <label className="studio-field">
                        <span>Note to the writer</span>
                        <textarea rows={3} value={note} maxLength={1000} placeholder="What needs to change before this can go live?" onChange={(event) => setNote(event.target.value)} />
                      </label>
                      <button type="button" className="studio-button" disabled={busy || !note.trim()} onClick={() => void changeStatus("request_changes")}>Request changes</button>
                    </div>
                  )}
                </>
              ) : status === "draft" ? (
                <div className="ed-review-box">
                  <label className="studio-field">
                    <span>Note to the editor (optional)</span>
                    <textarea rows={2} value={note} maxLength={1000} placeholder="Anything they should know?" onChange={(event) => setNote(event.target.value)} />
                  </label>
                  <button type="button" className="studio-button studio-button--primary" disabled={busy || blocking.length > 0} onClick={() => void changeStatus("submit")}>Submit for review</button>
                  {blocking.length > 0 && <small className="studio-hint">Fix {blocking.length} SEO {blocking.length === 1 ? "problem" : "problems"} first (see the SEO tab).</small>}
                </div>
              ) : status === "review" ? (
                <button type="button" className="studio-button" disabled={busy} onClick={() => void changeStatus("withdraw")}>Withdraw from review</button>
              ) : null}
              {live && <a className="studio-button studio-button--ghost" href={`/blog/${fields.slug}`} target="_blank" rel="noreferrer">View live post ↗</a>}
              {live && canPublish && <NewsletterPanel postId={initial.id} enabled={newsletter.enabled} initialSends={newsletter.sends} />}
              {(canPublish ? status === "draft" || status === "published" : status === "draft" && canRetire) && (
                <ArchivePanel archived={false} wasLive={wasLive} livePosts={livePosts} initialTarget={null} busy={busy} onArchive={(target) => void changeStatus("archive", target)} />
              )}
              {reviews.length > 0 && (
                <details className="ed-timeline" open={status === "review" || lastReview?.action === "changes_requested"}>
                  <summary>Review history ({reviews.length})</summary>
                  <ol>
                    {reviews.map((review) => (
                      <li key={review.id}>
                        <strong>{reviewLabels[review.action]}</strong> · {review.userName ?? "Removed account"} · <LocalTime iso={review.createdAt} />
                        {review.note && <p>{review.note}</p>}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </section>

            <fieldset disabled={locked} className="ed-fieldset">
            <AuthorsField value={fields.authorIds} options={authorOptions} onChange={(authorIds) => set({ authorIds })} />

            <label className="studio-field">
              <span>URL</span>
              <div className="ed-slug"><span>/blog/</span><input type="text" value={fields.slug} maxLength={75} onChange={(event) => set({ slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} onBlur={() => set({ slug: slugify(fields.slug) })} /></div>
              {initial.publishedAt && <small>Changing a published URL adds a redirect from the old one.</small>}
            </label>

            <label className="studio-field">
              <span>Excerpt</span>
              <textarea rows={3} value={fields.excerpt} maxLength={400} placeholder="One or two sentences for the blog list" onChange={(event) => set({ excerpt: event.target.value })} />
            </label>

            <label className="studio-field">
              <span>Tags</span>
              <input type="text" value={fields.tags} placeholder="RAG, Automation" onChange={(event) => set({ tags: event.target.value })} />
              <small>Separate with commas. Up to 8.</small>
            </label>

            <label className="studio-field">
              <span>Continue reading</span>
              <select value={fields.nextPostId ?? ""} onChange={(event) => set({ nextPostId: event.target.value || null })}>
                <option value="">Automatic: newest post with a shared tag</option>
                {livePosts.map((post) => <option key={post.id} value={post.id}>{post.title || "Untitled"}</option>)}
              </select>
              <small>Shown as a card at the end of the post. If the chosen post is unpublished later, the automatic pick takes over.</small>
            </label>

            <PagesField value={fields.showOn} onChange={(showOn) => set({ showOn })} />

            <div className="studio-field">
              <span>Cover image</span>
              {cover ? (
                <div className="ed-cover">
                  {/* eslint-disable-next-line @next/next/no-img-element -- studio preview */}
                  <img src={cover.url} alt={cover.alt} />
                  <input
                    type="text"
                    aria-label="Cover image alt text"
                    placeholder="Alt text: describe the cover image"
                    value={cover.alt}
                    maxLength={300}
                    onChange={(event) => setLibrary((items) => items.map((item) => (item.id === cover.id ? { ...item, alt: event.target.value } : item)))}
                    onBlur={async (event) => {
                      const result = await setMediaAlt(cover.id, event.target.value);
                      if (result.error) setMessage({ kind: "error", text: result.error });
                    }}
                  />
                  <button type="button" className="studio-button studio-button--ghost" onClick={() => set({ coverMediaId: null })}>Remove cover</button>
                </div>
              ) : <small>Shown on the blog list and when the post is shared. 1200×630 or larger works best.</small>}
              <button type="button" className="studio-button" onClick={() => setPicker("cover")}>{cover ? "Change cover" : "Choose from media library"}</button>
            </div>

            </fieldset>
            {status !== "published" && canRetire && (canPublish || status !== "review") && (
              <button type="button" className="studio-button studio-button--danger" onClick={() => void remove()}>Delete post</button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

type StoredReport = { fileName: string; words: number; imagesAdded: number; imagesReused: number; missingImages: string[]; htmlRemoved: number; warnings: string[] };

function ImportReportBanner({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  let report: StoredReport;
  try {
    report = JSON.parse(text);
  } catch {
    return null;
  }
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const summary = [plural(report.words, "word")];
  if (report.imagesAdded) summary.push(`${plural(report.imagesAdded, "image")} added to the library`);
  if (report.imagesReused) summary.push(`${plural(report.imagesReused, "image")} already in the library`);
  if (report.missingImages.length) summary.push(`${plural(report.missingImages.length, "image")} missing`);
  if (report.htmlRemoved) summary.push(`${plural(report.htmlRemoved, "HTML part")} removed`);
  return (
    <div className="studio-alert import-report" role="status">
      <div className="import-report-head">
        <strong>Imported “{report.fileName}”: {summary.join(", ")}.</strong>
        <button type="button" aria-label="Dismiss" onClick={onDismiss}>✕</button>
      </div>
      {report.missingImages.length > 0 && (
        <>
          <span>Replace these from the library before publishing (they show as “Missing image” boxes):</span>
          <ul>{report.missingImages.map((image) => <li key={image}>{image}</li>)}</ul>
        </>
      )}
      {report.warnings.length > 0 && <ul>{report.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
      <span className="studio-hint">It’s a draft: check the SEO tab, then publish or submit it for review as usual.</span>
    </div>
  );
}
