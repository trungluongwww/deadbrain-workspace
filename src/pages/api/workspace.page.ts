import type { NextApiRequest, NextApiResponse } from "next";
import { database, read } from "@/server/database";
import { schema } from "@/utils/workspace";
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.json(read());
  if (req.method !== "PUT") return res.status(405).end();
  const result = schema.safeParse(req.body);
  if (!result.success) return res.status(400).end();
  const { boards, revision, ledger } = result.data;
  const change = database()
    .prepare(
      "UPDATE workspace SET boards=?,revision=revision+1 WHERE id=1 AND revision=?",
    )
    .run(JSON.stringify({ boards, ledger }), revision);
  return res.status(change.changes ? 204 : 409).end();
}
