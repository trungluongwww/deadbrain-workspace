import { z } from "zod";
import type { JSONContent } from "@tiptap/react";
import { randomUuid } from "./randomId";

export const canvasWidth = 760;
const point = z.tuple([
  z.number().min(0).max(canvasWidth),
  z.number().nonnegative(),
]);
const strokeSchema = z.object({
  kind: z.enum(["brush", "rectangle", "ellipse", "arrow", "line"]),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  width: z.number().min(1).max(24),
  points: z.array(point).min(1),
});
export type Stroke = z.infer<typeof strokeSchema>;
export type Point = z.infer<typeof point>;
export type Tool = Stroke["kind"] | "eraser";
const node: z.ZodType<JSONContent> = z.lazy(() =>
  z.object({
    type: z.enum([
      "paragraph",
      "heading",
      "text",
      "bulletList",
      "orderedList",
      "listItem",
      "hardBreak",
    ]),
    attrs: z
      .object({
        level: z.number().optional(),
        start: z.number().optional(),
        type: z.string().nullable().optional(),
      })
      .optional(),
    text: z.string().optional(),
    marks: z
      .array(
        z.object({ type: z.enum(["bold", "italic", "underline", "strike"]) }),
      )
      .optional(),
    content: z.array(node).optional(),
  }),
);
export const noteKey = z.object({
  id: z.uuid(),
  revision: z.int().nonnegative(),
});
export const noteSchema = noteKey.extend({
  title: z.string().max(250),
  doc: z.object({ type: z.literal("doc"), content: z.array(node) }),
  strokes: z.array(strokeSchema),
});
export type Note = {
  id: string;
  revision: number;
  title: string;
  doc: JSONContent;
  strokes: Stroke[];
  updated: number;
};
export function newNote(): Note {
  return {
    id: randomUuid(),
    revision: 0,
    title: "",
    doc: { type: "doc", content: [{ type: "paragraph" }] },
    strokes: [],
    updated: 0,
  };
}
export function plainText(node: JSONContent): string {
  return (
    node.text ??
    node.content
      ?.map(plainText)
      .join(node.type === "paragraph" || node.type === "heading" ? "" : " ") ??
    ""
  );
}
