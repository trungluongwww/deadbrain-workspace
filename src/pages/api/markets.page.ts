import type { NextApiRequest, NextApiResponse } from "next";
import { database } from "@/server/database";
import { assetType, getPrices, yahoo } from "@/server/markets";
import {
  initialLists,
  symbolSchema,
  watchlists,
  type Watchlist,
} from "@/utils/markets";

const id = 4;
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET" && req.query.q !== undefined) {
    const q = req.query.q;
    if (typeof q !== "string" || !q.trim() || q.length > 60)
      return res.status(400).end();
    try {
      const data = await yahoo(
        "v1/finance/search?newsCount=0&quotesCount=20&q=" +
          encodeURIComponent(q),
      );
      return res.json(
        data.quotes.flatMap(
          (item: {
            quoteType: string;
            symbol: string;
            shortname?: string;
            longname?: string;
          }) => {
            if (
              !assetType.safeParse(item.quoteType).success ||
              !symbolSchema.safeParse(item.symbol).success
            )
              return [];
            return [
              {
                symbol: item.symbol,
                type: item.quoteType,
                name: (item.longname || item.shortname || item.symbol)
                  .trim()
                  .slice(0, 120),
              },
            ];
          },
        ),
      );
    } catch {
      return res.status(502).end();
    }
  }
  const db = database();
  if (req.method === "GET") {
    const row = db
      .prepare("SELECT revision,boards FROM workspace WHERE id=?")
      .get(id);
    const lists: Watchlist[] = row
      ? JSON.parse(String(row.boards))
      : initialLists;
    if (req.query.list !== undefined) {
      const ids = new Set([req.query.list].flat());
      const visible = lists.filter((l) => ids.has(l.id));
      if (!visible.length) return res.status(404).end();
      const { prices, refreshAfterMs } = await getPrices(
        visible.flatMap((list) => list.items.map((i) => i.symbol)),
      );
      res.setHeader("X-Refresh-After-Ms", refreshAfterMs);
      return res.json(prices);
    }
    return res.json({ revision: row?.revision ?? 0, lists });
  }
  if (req.method !== "PUT") return res.status(405).end();
  const parsed = watchlists.safeParse(req.body);
  if (!parsed.success) return res.status(400).end();
  const { revision, lists } = parsed.data;
  const body = JSON.stringify(lists);
  const result =
    revision === 0
      ? db
          .prepare(
            "INSERT OR IGNORE INTO workspace(id,revision,boards) VALUES(?,1,?)",
          )
          .run(id, body)
      : db
          .prepare(
            "UPDATE workspace SET boards=?,revision=revision+1 WHERE id=? AND revision=?",
          )
          .run(body, id, revision);
  return res.status(result.changes ? 204 : 409).end();
}
