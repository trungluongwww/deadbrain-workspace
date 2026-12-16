import type { NextApiRequest, NextApiResponse } from "next";
import { database } from "@/server/database";
import { librarySchema, videoIdSchema, watchUrl } from "@/utils/youtube";

const libraryId = 3;
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET" && req.query.videoId !== undefined) {
    const id = videoIdSchema.safeParse(req.query.videoId);
    if (!id.success) return res.status(400).end();
    try {
      const params = new URLSearchParams({
        url: watchUrl(id.data),
        format: "json",
      });
      const response = await fetch("https://www.youtube.com/oembed?" + params, {
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) {
        const { title } = await response.json();
        if (typeof title === "string" && title.trim())
          return res.json({ title: title.trim().slice(0, 250) });
      }
    } catch {
      // The editor also accepts a manual title.
    }
    return res.status(502).end();
  }
  const db = database();
  if (req.method === "GET") {
    const row = db
      .prepare("SELECT revision,boards FROM workspace WHERE id=?")
      .get(libraryId);
    return res.json(
      row
        ? { ...JSON.parse(String(row.boards)), revision: row.revision }
        : { revision: 0, albums: [], videos: [] },
    );
  }
  if (req.method !== "PUT") return res.status(405).end();
  const parsed = librarySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).end();
  const { revision, albums, videos } = parsed.data;
  const body = JSON.stringify({ albums, videos });
  const result =
    revision === 0
      ? db
          .prepare(
            "INSERT OR IGNORE INTO workspace(id,revision,boards) VALUES(?,1,?)",
          )
          .run(libraryId, body)
      : db
          .prepare(
            "UPDATE workspace SET boards=?,revision=revision+1 WHERE id=? AND revision=?",
          )
          .run(body, libraryId, revision);
  return res.status(result.changes ? 204 : 409).end();
}
