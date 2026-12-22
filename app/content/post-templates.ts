import type { JSONContent } from "@tiptap/core";

/**
 * Starting outlines for new posts. A line in [[double brackets]] is a note to the writer:
 * a post can't be published until every one is replaced or deleted (see lib/blog/seo.ts).
 */
type Template = { id: string; name: string; description: string; outline: string[] };

export const postTemplates: Template[] = [
  {
    id: "how-to",
    name: "How-to guide",
    description: "Steps to reach one result, with the mistakes to avoid.",
    outline: [
      "[[Say what the reader will have at the end and who this is for. Use the focus keyword here.]]",
      "## What You Need First",
      "- [[A tool, account or file they need]]",
      "- [[Something they should already know]]",
      "## Step 1: [[Start with a verb]]",
      "[[What to do, why it matters, and how to tell it worked. Add a screenshot if it helps.]]",
      "## Step 2: [[Start with a verb]]",
      "[[Keep each step to one action.]]",
      "## Step 3: [[Start with a verb]]",
      "[[Add or remove steps as needed.]]",
      "## Common Mistakes",
      "- [[What goes wrong, and the fix]]",
      "## What to Do Next",
      "[[Link to a related service page, case study or post.]]",
    ],
  },
  {
    id: "case-study",
    name: "Build write-up",
    description: "A real project: the problem, what you built and what changed.",
    outline: [
      "[[One or two sentences: who had the problem, what you built and the main result.]]",
      "## The Problem",
      "[[What people did by hand, how long it took and what went wrong.]]",
      "## What I Built",
      "[[The parts and how they fit together. A diagram works well here.]]",
      "### The Hard Part",
      "[[The decision that mattered most, and what you tried first.]]",
      "## What Changed",
      "[[Numbers from before and after, and how you measured them.]]",
      "## What I’d Do Differently",
      "[[The limits you found. Be specific.]]",
      "## Is This Right for Your Team?",
      "[[When it fits, when it doesn’t, and a link to the matching service page.]]",
    ],
  },
  {
    id: "comparison",
    name: "Comparison",
    description: "Two options side by side, with a clear pick for each case.",
    outline: [
      "[[Name both options and give the short answer straight away.]]",
      "## The Short Version",
      "| | [[Option A]] | [[Option B]] |",
      "| Best for | [[…]] | [[…]] |",
      "| Cost | [[…]] | [[…]] |",
      "| Main limit | [[…]] | [[…]] |",
      "## When to Choose [[Option A]]",
      "[[The situations where it wins, with an example.]]",
      "## When to Choose [[Option B]]",
      "[[The situations where it wins, with an example.]]",
      "## How I Compared Them",
      "[[What you tested, on what data, and what you didn’t test.]]",
      "## My Pick",
      "[[What you’d use by default, and why.]]",
    ],
  },
  {
    id: "test-results",
    name: "Test results",
    description: "A question you tested, how you tested it and what you found.",
    outline: [
      "[[The question, and the answer in one sentence.]]",
      "## Why I Tested This",
      "[[The decision this helps someone make.]]",
      "## How I Tested It",
      "1. [[The data or examples you used, and how many]]",
      "2. [[What you ran]]",
      "3. [[How you scored it]]",
      "## Results",
      "| Test | Result | Notes |",
      "| [[Name]] | [[Number]] | [[What it means]] |",
      "## What Surprised Me",
      "[[The result you didn’t expect, with the example that shows it.]]",
      "## What This Doesn’t Show",
      "[[The limits of the test.]]",
    ],
  },
];

const paragraph = (text: string): JSONContent => ({ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) });

export function templateContent(id: string): JSONContent | null {
  const template = postTemplates.find((item) => item.id === id);
  if (!template) return null;
  const content: JSONContent[] = [];
  /** Lines of the same kind in a row share one list or table. */
  const addTo = (type: string, child: JSONContent) => {
    const last = content.at(-1);
    if (last?.type === type) last.content!.push(child);
    else content.push({ type, content: [child] });
  };
  for (const line of template.outline) {
    const heading = line.match(/^(#{2,4}) (.*)$/);
    if (heading) content.push({ type: "heading", attrs: { level: heading[1].length }, content: [{ type: "text", text: heading[2] }] });
    else if (line.startsWith("- ")) addTo("bulletList", { type: "listItem", content: [paragraph(line.slice(2))] });
    else if (/^\d+\. /.test(line)) addTo("orderedList", { type: "listItem", content: [paragraph(line.replace(/^\d+\. /, ""))] });
    else if (line.startsWith("|")) {
      const cell = content.at(-1)?.type === "table" ? "tableCell" : "tableHeader";
      addTo("table", { type: "tableRow", content: line.split("|").slice(1, -1).map((text) => ({ type: cell, content: [paragraph(text.trim())] })) });
    } else content.push(paragraph(line));
  }
  return { type: "doc", content };
}
