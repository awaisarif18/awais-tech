import { getSchema, type Extensions, type JSONContent } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { blogExtensions, BlogImage, Callout, CtaButton, Faq, Gallery } from "../../../lib/blog/extensions";
import { BlockMoves, TidyGalleries } from "./block-moves";
import { CommentMarks } from "./comment-marks";
import { CalloutView, CtaView, FaqView, GalleryView, ImageView } from "./node-views";
import { Readability } from "./readability";

const withViews: Record<string, Extensions[number]> = {
  image: BlogImage.extend({ addNodeView: () => ReactNodeViewRenderer(ImageView) }),
  gallery: Gallery.extend({ addNodeView: () => ReactNodeViewRenderer(GalleryView) }),
  callout: Callout.extend({ addNodeView: () => ReactNodeViewRenderer(CalloutView) }),
  ctaButton: CtaButton.extend({ addNodeView: () => ReactNodeViewRenderer(CtaView) }),
  faq: Faq.extend({ addNodeView: () => ReactNodeViewRenderer(FaqView) }),
};

/**
 * Saved content the way the editor will hold it: attributes added since it was saved, and an empty
 * line at the end if there's none. Otherwise only opening a post would look like an edit.
 */
export function editorContent(saved: JSONContent): JSONContent {
  try {
    const doc = getSchema(blogExtensions()).nodeFromJSON(saved).toJSON() as JSONContent;
    return doc.content?.at(-1)?.type === "paragraph" ? doc : { ...doc, content: [...(doc.content ?? []), { type: "paragraph" }] };
  } catch {
    return saved;
  }
}

/** The shared schema, with editing controls for the custom blocks. */
export function editorExtensions(): Extensions {
  return [
    ...blogExtensions().map((extension) => withViews[extension.name] ?? extension),
    Readability,
    BlockMoves,
    TidyGalleries,
    CommentMarks,
    Placeholder.configure({
      placeholder: ({ node }) => (node.type.name === "heading" ? "Heading" : "Write, or type / to add a block…"),
    }),
  ];
}
