import type { NextApiRequest, NextApiResponse } from "next";
import { getMarketHistory } from "@/server/markets";
import { symbolSchema } from "@/utils/markets";
import { z } from "zod";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") return res.status(405).end();
  const symbol = symbolSchema.safeParse(req.query.symbol);
  const before = z.iso.date().optional().safeParse(req.query.before);
  if (!symbol.success || !before.success) return res.status(400).end();
  try {
    const history = await getMarketHistory(symbol.data, before.data);
    res.setHeader(
      "Cache-Control",
      before.data ? "private, max-age=3600" : "private, max-age=60",
    );
    return res.json(history);
  } catch {
    return res.status(502).end();
  }
}
