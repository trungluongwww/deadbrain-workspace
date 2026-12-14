import type { NextApiRequest, NextApiResponse } from "next";
import { deleteNote, writeNote } from "@/server/notes";
import { noteKey, noteSchema } from "@/utils/notes";

export const config = { api: { bodyParser: { sizeLimit: "8mb" } } };
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "DELETE") {
    const key = noteKey.safeParse(req.body);
    if (!key.success) return res.status(400).end();
    return res
      .status(deleteNote(key.data.id, key.data.revision) ? 204 : 409)
      .end();
  }
  if (req.method !== "PUT") return res.status(405).end();
  const note = noteSchema.safeParse(req.body);
  if (!note.success) return res.status(400).end();
  return res.status(writeNote(note.data) ? 204 : 409).end();
}
