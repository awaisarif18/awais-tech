import { postTemplates } from "../content/post-templates";
import { newPost } from "./posts/actions";

/** An empty post in one click, or a window with outlines to start from. */
export function NewPost() {
  return (
    <>
      <button type="button" className="studio-button" popoverTarget="post-templates">Templates</button>
      <form action={newPost}>
        <button className="studio-button studio-button--primary">New post</button>
      </form>
      <div id="post-templates" popover="auto" className="templates" role="dialog" aria-labelledby="templates-title">
        <form action={newPost}>
          <h2 id="templates-title">Start from a template</h2>
          <p className="studio-hint">Each one is an outline with notes in [[double brackets]]. Replace or delete every note before you publish. To reuse one of your own posts, choose Duplicate in the list.</p>
          <div className="templates-list">
            {postTemplates.map((template) => (
              <button key={template.id} name="template" value={template.id}>
                <strong>{template.name}</strong>
                <span>{template.description}</span>
              </button>
            ))}
          </div>
          <button type="button" className="studio-button studio-button--ghost" popoverTarget="post-templates" popoverTargetAction="hide">Cancel</button>
        </form>
      </div>
    </>
  );
}
