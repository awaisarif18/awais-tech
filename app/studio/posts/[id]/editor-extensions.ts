import type { Extensions } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { blogExtensions, BlogImage, Callout, CtaButton, Faq, Gallery } from "../../../lib/blog/extensions";
import { BlockMoves, TidyGalleries } from "./block-moves";
import { CalloutView, CtaView, FaqView, GalleryView, ImageView } from "./node-views";
import { Readability } from "./readability";

const withViews: Record<string, Extensions[number]> = {
  image: BlogImage.extend({ addNodeView: () => ReactNodeViewRenderer(ImageView) }),
  gallery: Gallery.extend({ addNodeView: () => ReactNodeViewRenderer(GalleryView) }),
  callout: Callout.extend({ addNodeView: () => ReactNodeViewRenderer(CalloutView) }),
  ctaButton: CtaButton.extend({ addNodeView: () => ReactNodeViewRenderer(CtaView) }),
  faq: Faq.extend({ addNodeView: () => ReactNodeViewRenderer(FaqView) }),
};

/** The shared schema, with editing controls for the custom blocks. */
export function editorExtensions(): Extensions {
  return [
    ...blogExtensions().map((extension) => withViews[extension.name] ?? extension),
    Readability,
    BlockMoves,
    TidyGalleries,
    Placeholder.configure({
      placeholder: ({ node }) => (node.type.name === "heading" ? "Heading" : "Write, or type / to add a block…"),
    }),
  ];
}
