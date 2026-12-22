"use client";

import { useEffect, useRef } from "react";

/** "Mod" is Ctrl, or ⌘ on a Mac. Formatting keys come from the editor itself. */
const groups: { title: string; keys: [string, string][] }[] = [
  { title: "Writing", keys: [["/", "Insert any block"], ["Mod K", "Add or edit a link"], ["Shift Enter", "New line in the same paragraph"], ["Mod Z", "Undo"], ["Mod Shift Z", "Redo"], ["Tab", "Next table cell, or indent a list item"]] },
  { title: "Formatting", keys: [["Mod B", "Bold"], ["Mod I", "Italic"], ["Mod U", "Underline"], ["Mod Shift S", "Strikethrough"], ["Mod E", "Inline code"]] },
  { title: "Blocks", keys: [["Mod Alt 2", "Heading 2 (also 3 and 4)"], ["Mod Alt 0", "Paragraph"], ["Mod Shift 8", "Bulleted list"], ["Mod Shift 7", "Numbered list"], ["Mod Shift B", "Quote"], ["Mod Alt C", "Code block"], ["Alt Shift ↑", "Move the block up (↓ for down)"], ["Mod Alt M", "Comment on the selected text"]] },
  { title: "Type and it converts", keys: [["## + space", "Heading 2"], ["- + space", "Bulleted list"], ["1. + space", "Numbered list"], ["> + space", "Quote"], ["``` + space", "Code block"], ["---", "Divider"], ["**text**", "Bold"]] },
  { title: "Studio", keys: [["Mod S", "Save now"], ["Mod Shift F", "Focus mode on or off"], ["?", "This list (Mod / while writing)"]] },
];

export function ShortcutList({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const name = (text: string) => text.replace(/Mod/g, mac ? "⌘" : "Ctrl").replace(/Alt/g, mac ? "⌥" : "Alt");
  return (
    <dialog ref={dialog} className="hist-dialog shortcuts" onClose={onClose} aria-labelledby="shortcuts-title">
      <div className="hist-dialog-inner">
        <header className="hist-dialog-head">
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button type="button" className="studio-button" onClick={() => dialog.current?.close()}>Close</button>
        </header>
        <div className="shortcuts-groups">
          {groups.map((group) => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              <dl>
                {group.keys.map(([keys, label]) => (
                  <div key={keys}>
                    <dt>{group.title === "Type and it converts" ? <code>{keys}</code> : name(keys).split(" ").map((key) => <kbd key={key}>{key}</kbd>)}</dt>
                    <dd>{name(label)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
