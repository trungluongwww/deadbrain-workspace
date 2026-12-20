import test from "node:test";
import assert from "node:assert/strict";
import { initialLists, watchlists } from "../src/utils/markets.ts";
import { readQuote, getPrices } from "../src/server/markets.ts";

const example = {
  meta: {
    instrumentType: "INDEX",
    regularMarketTime: 100,
    regularMarketPrice: 990,
    chartPreviousClose: 1000,
  },
  indicators: {
    quote: [{ open: [994], high: [1001], low: [988], volume: [0] }],
  },
};
test("Watchlists store only symbols and names, unique within each list", () => {
  const list = initialLists[0];
  const item = { ...list.items[0], price: 42 };
  const parse = (lists) => watchlists.safeParse({ revision: 0, lists });
  assert.deepEqual(parse([{ ...list, items: [item] }]).data.lists[0].items, [
    list.items[0],
  ]);
  assert.equal(parse([{ ...list, items: [item, item] }]).success, false);
  assert.equal(
    parse([list, { ...list, id: "other", name: " global " }]).success,
    false,
  );
  assert.equal(
    parse([list, { ...list, id: "other", name: "Asia" }]).success,
    true,
  );
  assert.equal(
    parse([{ ...list, items: [{ ...item, symbol: "../" }] }]).success,
    false,
  );
  assert.equal(parse([]).success, true);
});
test("Daily change uses previous close and leaves missing fields empty", () => {
  assert.deepEqual(readQuote(example).quote, {
    decimals: undefined,
    currency: undefined,
    price: 990,
    change: -10,
    percent: -1,
    time: 100000,
    open: 994,
    high: 1001,
    low: 988,
    volume: null,
  });
  const { quote } = readQuote({
    ...example,
    meta: { ...example.meta, chartPreviousClose: null },
  });
  assert.equal(quote.percent, null);
  assert.equal(quote.change, null);
  assert.throws(() =>
    readQuote({
      ...example,
      meta: { ...example.meta, instrumentType: "OPTION" },
    }),
  );
});
test("All six Yahoo asset classes support their native ticker format and precision", () => {
  const items = Object.entries({
    INDEX: "^VNINDEX.VN",
    CRYPTOCURRENCY: "BTC-USD",
    EQUITY: "FPT.VN",
    CURRENCY: "EURUSD=X",
    FUTURE: "GC=F",
    ETF: "SPY",
  }).map(([name, symbol]) => {
    const { quote } = readQuote({
      ...example,
      meta: {
        ...example.meta,
        instrumentType: name,
        priceHint: 4,
        currency: "USD",
      },
    });
    assert.equal(quote.decimals, 4);
    assert.equal(quote.currency, "USD");
    return { symbol, name };
  });
  const parse = (items) =>
    watchlists.safeParse({
      revision: 1,
      lists: [{ id: "global", name: "Markets", items }],
    });
  assert.equal(parse(items).success, true);
  assert.equal(parse([{ symbol: "GC=F?x", name: "Gold" }]).success, false);
});
test("CME futures can arrive as aliases even when daily candles are missing", () => {
  const meta = {
    ...example.meta,
    instrumentType: "ALTSYMBOL",
    isCMEFuture: true,
  };
  const { quote } = readQuote({ meta, indicators: { quote: [{}] } });
  assert.equal(quote.price, 990);
  assert.equal(quote.open, null);
  assert.throws(() =>
    readQuote({ ...example, meta: { ...meta, isCMEFuture: false } }),
  );
});
test("Visible lists share provider concurrency and deduplicate symbols", async (t) => {
  let active = 0,
    peak = 0;
  const mock = t.mock.method(globalThis, "fetch", async () => {
    peak = Math.max(++active, peak);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active--;
    return Response.json({ chart: { result: [example] } });
  });
  await Promise.all([
    getPrices(["A", "B", "C", "D", "E"]),
    getPrices(["C", "D", "E", "F", "G", "H"]),
  ]);
  assert.equal(mock.mock.callCount(), 8);
  assert.equal(peak, 4);
});
test("Overlapping requests share quotes and preserve stale values on failure", async (t) => {
  let now = 100000;
  t.mock.method(Date, "now", () => now);
  const mock = t.mock.method(globalThis, "fetch", async (url) => {
    if (now > 100000 || url.includes("FAIL")) throw Error();
    return Response.json({ chart: { result: [example] } });
  });
  const [first] = await Promise.all([
    getPrices(["OK", "FAIL"]),
    getPrices(["OK"]),
  ]);
  assert.equal(first.OK.stale, false);
  assert.equal(first.FAIL.stale, true);
  await getPrices(["OK", "FAIL"]);
  assert.equal(mock.mock.callCount(), 2);
  now += 31000;
  const last = await getPrices(["OK", "FAIL"]);
  assert.equal(last.OK.stale, true);
  assert.equal(last.OK.quote.price, 990);
  assert.equal(mock.mock.callCount(), 3);
});
