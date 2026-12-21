import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  indices,
  initialLists,
  marketImages,
  watchlists,
} from "../src/utils/markets.ts";
import { readQuote, getPrices } from "../src/server/markets.ts";

test("Built-in indices use bundled flags and currency pairs preserve order", () => {
  for (const { symbol, country } of indices) {
    const path = `/flags/${country}.png`;
    assert.deepEqual(marketImages(symbol), [path]);
    assert.ok(existsSync(new URL("../public" + path, import.meta.url)));
  }
  assert.deepEqual(marketImages("EURUSD=X"), [
    "/flags/eu.png",
    "/flags/us.png",
  ]);
  assert.deepEqual(marketImages("JPY=X"), ["/flags/us.png", "/flags/jp.png"]);
  assert.deepEqual(marketImages("GC=F"), []);
  assert.deepEqual(marketImages("^UNKNOWN"), []);
  assert.match(marketImages("BTC-USD")[0], /\/BTCUSD\.png$/);
  assert.match(marketImages("FPT.VN")[0], /\/image\/FPT$/);
  assert.match(marketImages("NVDA")[0], /\/NVDA\.png$/);
});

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
    status: "unknown",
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
test("Trading hours use inclusive open, exclusive close and handle missing sessions", (t) => {
  let now = 99;
  t.mock.method(Date, "now", () => now * 1000);
  const status = (extra = {}) =>
    readQuote({
      ...example,
      meta: {
        ...example.meta,
        currentTradingPeriod: { regular: { start: 100, end: 200 } },
        ...extra,
      },
    }).quote.status;
  assert.equal(status(), "closed");
  now = 100;
  assert.equal(status(), "open");
  assert.equal(status({ marketState: "POST" }), "closed");
  assert.equal(status({ currentTradingPeriod: null }), "unknown");
  now = 200;
  assert.equal(status(), "closed");
  assert.equal(status({ instrumentType: "CRYPTOCURRENCY" }), "open");
  now = 10000;
  assert.equal(
    status({
      instrumentType: "FUTURE",
      currentTradingPeriod: { regular: { start: 9000, end: 20000 } },
    }),
    "unknown",
  );
});
test("Cached prices refresh at session boundaries", async (t) => {
  let now = 90000;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      chart: {
        result: [
          {
            ...example,
            meta: {
              ...example.meta,
              currentTradingPeriod: { regular: { start: 100, end: 120 } },
            },
          },
        ],
      },
    }),
  );
  const status = async () => {
    const { prices, refreshAfterMs } = await getPrices(["BOUNDARY"]);
    return [prices.BOUNDARY.quote.status, refreshAfterMs];
  };
  assert.deepEqual(await status(), ["closed", 10000]);
  now = 100000;
  assert.deepEqual(await status(), ["open", 5000]);
  now = 118000;
  assert.deepEqual(await status(), ["open", 2000]);
  now = 120000;
  assert.deepEqual(await status(), ["closed", 60000]);
});
test("Mixed watchlists fetch only due symbols and share the closed-session cache", async (t) => {
  let now = 1_800_000;
  t.mock.method(Date, "now", () => now);
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const symbol = new URL(url).pathname.split("/").at(-1);
    calls.push(symbol);
    const marketState =
      symbol === "ACTIVE"
        ? "REGULAR"
        : symbol === "INACTIVE"
          ? "CLOSED"
          : undefined;
    return Response.json({
      chart: {
        result: [{ ...example, meta: { ...example.meta, marketState } }],
      },
    });
  });
  const mixed = ["ACTIVE", "INACTIVE", "UNCERTAIN"];
  assert.equal((await getPrices(mixed)).refreshAfterMs, 5000);
  assert.equal((await getPrices(["INACTIVE"])).refreshAfterMs, 600000);
  assert.equal((await getPrices(["UNCERTAIN"])).refreshAfterMs, 60000);
  calls.length = 0;
  now += 15000;
  await getPrices(mixed);
  assert.deepEqual(calls, ["ACTIVE"]);
  now += 45000;
  await getPrices(mixed);
  assert.deepEqual(calls, ["ACTIVE", "ACTIVE", "UNCERTAIN"]);
  assert.equal((await getPrices(["INACTIVE"])).refreshAfterMs, 540000);
  now += 540000;
  await getPrices(["INACTIVE"]);
  assert.equal(calls.at(-1), "INACTIVE");
});
test("Polling adapts to distinct open symbols when visible lists change", async (t) => {
  let now = 2_000_000;
  t.mock.method(Date, "now", () => now);
  const mock = t.mock.method(globalThis, "fetch", async (url) => {
    const marketState = url.includes("OFFLINE") ? "CLOSED" : "REGULAR";
    return Response.json({
      chart: {
        result: [{ ...example, meta: { ...example.meta, marketState } }],
      },
    });
  });
  const symbols = Array.from({ length: 51 }, (_, i) => "TICKER" + i);
  for (const [count, delay] of [
    [1, 5000],
    [5, 5000],
    [6, 10000],
    [10, 10000],
    [11, 15000],
    [20, 15000],
    [21, 30000],
    [50, 30000],
    [51, 30000],
  ]) {
    const result = await getPrices([
      ...symbols.slice(0, count),
      "TICKER0",
      "OFFLINE",
    ]);
    assert.equal(result.refreshAfterMs, delay);
  }
  assert.equal(mock.mock.callCount(), 52);
  now += 5000;
  assert.equal((await getPrices(symbols)).refreshAfterMs, 25000);
  assert.equal(mock.mock.callCount(), 52);
  assert.equal((await getPrices(symbols.slice(0, 5))).refreshAfterMs, 5000);
  assert.equal(mock.mock.callCount(), 57);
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
  assert.equal(first.prices.OK.stale, false);
  assert.equal(first.prices.FAIL.stale, true);
  await getPrices(["OK", "FAIL"]);
  assert.equal(mock.mock.callCount(), 2);
  now += 60000;
  const last = await getPrices(["OK", "FAIL"]);
  assert.equal(last.prices.OK.stale, true);
  assert.equal(last.prices.OK.quote.price, 990);
  assert.equal(mock.mock.callCount(), 4);
});
