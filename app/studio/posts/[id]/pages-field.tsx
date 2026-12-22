"use client";

import { postPages } from "../../../content/post-pages";

/** Which service pages and case studies list this post under "From the Blog". */
export function PagesField({ value, onChange }: { value: string[]; onChange: (paths: string[]) => void }) {
  return (
    <fieldset className="studio-field ed-pages">
      <legend>Show on pages</legend>
      {(["Services", "Case studies"] as const).map((group) => (
        <div key={group}>
          <span className="studio-hint">{group}</span>
          {postPages.filter((page) => page.group === group).map((page) => (
            <label key={page.path}>
              <input
                type="checkbox"
                checked={value.includes(page.path)}
                onChange={(event) => onChange(event.target.checked ? [...value, page.path] : value.filter((path) => path !== page.path))}
              />
              {page.label}
            </label>
          ))}
        </div>
      ))}
      <small>The post is linked from these pages while it’s live. New posts always show on the homepage.</small>
    </fieldset>
  );
}
