import type { NextApiRequest, NextApiResponse } from "next";
import { database } from "@/server/database";
import { todoSchema } from "@/utils/todos";

// Workspace 1 holds the original boards and ledger. Todos have their own revision.
const todoId = 2;
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  const db = database();
  if (req.method === "GET") {
    const row = db
      .prepare("SELECT revision,boards FROM workspace WHERE id=?")
      .get(todoId);
    return res.json({
      revision: row?.revision ?? 0,
      tasks: row ? JSON.parse(String(row.boards)) : [],
    });
  }
  if (req.method !== "PUT") return res.status(405).end();
  const parsed = todoSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).end();
  const { revision, tasks } = parsed.data;
  const result =
    revision === 0
      ? db
          .prepare(
            "INSERT OR IGNORE INTO workspace(id,revision,boards) VALUES(?,1,?)",
          )
          .run(todoId, JSON.stringify(tasks))
      : db
          .prepare(
            "UPDATE workspace SET boards=?,revision=revision+1 WHERE id=? AND revision=?",
          )
          .run(JSON.stringify(tasks), todoId, revision);
  return res.status(result.changes ? 204 : 409).end();
}
