import { useConfirm } from "@/components/ConfirmModal";
import { useEffect, useRef, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { useLanguage } from "@/i18n";
import { randomId } from "@/utils/randomId";
import {
  indices,
  symbolSchema,
  type Instrument,
  type Watchlist,
  type SearchResult,
} from "@/utils/markets";
import { searchMarkets } from "@/repositories/marketRepository";
import MarketIcon from "./MarketIcon";
import s from "./index.module.css";

export type Mode = "new" | "edit" | "add";
const types: Record<string, string> = {
  CUSTOM: "Mã nhập trực tiếp",
  INDEX: "Chỉ số",
  CRYPTOCURRENCY: "Tiền điện tử",
  EQUITY: "Cổ phiếu",
  CURRENCY: "Ngoại tệ",
  FUTURE: "Hợp đồng tương lai",
  ETF: "Quỹ ETF",
};
const suggestions = [
  {
    symbol: "BTC-USD",
    name: "Bitcoin USD",
    type: "CRYPTOCURRENCY",
    alias: "BTC",
  },
  { symbol: "FPT.VN", name: "FPT Corporation", type: "EQUITY", alias: "FPT" },
  { symbol: "EURUSD=X", name: "EUR/USD", type: "CURRENCY", alias: "EURUSD" },
  { symbol: "GC=F", name: "Gold", type: "FUTURE", alias: "Vàng" },
  { symbol: "SPY", name: "SPDR S&P 500 ETF", type: "ETF", alias: "SPY" },
  ...indices.map((item) => ({ ...item, type: "INDEX" })),
];

export default function Editor({
  mode,
  lists,
  list,
  busy,
  error,
  close,
  save,
}: {
  mode: Mode;
  lists: Watchlist[];
  list?: Watchlist;
  busy: boolean;
  error: string;
  close: () => void;
  save: (next?: Watchlist) => void;
}) {
  const { t, translate } = useLanguage();
  const ask = useConfirm();
  const dialog = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(mode === "edit" ? list!.name : "");
  const [items, setItems] = useState<Instrument[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState("");
  const adding = mode === "add";
  const name = value.trim();
  const query = name.toUpperCase();
  const duplicate = lists.some(
    (l) =>
      (mode === "new" || l.id !== list?.id) &&
      l.name.toLowerCase() === name.toLowerCase(),
  );
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!adding) return;
    setResults([]);
    setStatus("");
    if (!query) return;
    const controller = new AbortController();
    setStatus("Đang tải…");
    const timer = setTimeout(async () => {
      try {
        const found = await searchMarkets(query, controller.signal);
        if (!controller.signal.aborted) {
          setResults(found);
          setStatus("");
        }
      } catch {
        if (!controller.signal.aborted)
          setStatus("Không tìm được trên Yahoo Finance.");
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [adding, query]);
  const options = new Map<string, SearchResult>();
  for (const { symbol, name, alias, type } of suggestions) {
    if ([symbol, name, alias].some((v) => v.toUpperCase().includes(query)))
      options.set(symbol, { symbol, name, type });
  }
  for (const item of results)
    if (!options.has(item.symbol)) options.set(item.symbol, item);
  if (symbolSchema.safeParse(query).success && !options.has(query))
    options.set(query, { symbol: query, name: query, type: "CUSTOM" });
  const valid = adding ? items.length > 0 : name && !duplicate;
  const title = adding
    ? t("Thêm mã")
    : mode === "new"
      ? t("Tạo danh mục")
      : t("Sửa danh mục");
  return (
    <dialog
      className={s.dialog}
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid || busy) return;
          save(
            adding
              ? { ...list!, items: [...list!.items, ...items] }
              : {
                  id: mode === "new" ? randomId() : list!.id,
                  name,
                  items: mode === "new" ? [] : list!.items,
                },
          );
        }}
      >
        <h2>{title}</h2>
        <label className={s.field}>
          {adding ? <Search size={17} /> : t("Tên danh mục")}
          <input
            autoFocus
            maxLength={adding ? 60 : 48}
            aria-label={adding ? t("Tìm theo tên hoặc mã") : t("Tên danh mục")}
            placeholder={adding ? t("Tìm theo tên hoặc mã") : ""}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        {adding ? (
          <>
            <div className={s.options}>
              {[...options.values()].map((item) => {
                const existing = list!.items.some(
                  (i) => i.symbol === item.symbol,
                );
                const checked = items.some((i) => i.symbol === item.symbol);
                return (
                  <label key={item.symbol}>
                    <input
                      type="checkbox"
                      checked={existing || checked}
                      disabled={
                        busy ||
                        existing ||
                        (!checked && items.length + list!.items.length >= 50)
                      }
                      onChange={() =>
                        setItems(
                          checked
                            ? items.filter((i) => i.symbol !== item.symbol)
                            : [...items, item],
                        )
                      }
                    />
                    <MarketIcon symbol={item.symbol} />
                    <span>
                      <b>{item.symbol}</b> · {translate(types[item.type])}
                      <small>{item.name}</small>
                    </span>
                  </label>
                );
              })}
              {status ? (
                <p>{translate(status)}</p>
              ) : (
                !options.size && <p>{t("Không tìm thấy mã.")}</p>
              )}
            </div>
            <small>{t("Chọn tối đa 50 mã cho mỗi danh mục.")}</small>
          </>
        ) : (
          duplicate && <p role="alert">{t("Tên danh mục đã tồn tại.")}</p>
        )}
        {error && <p role="alert">{translate(error)}</p>}
        <footer>
          {mode === "edit" && (
            <button
              type="button"
              className={s.delete}
              disabled={busy}
              onClick={async () => {
                if (
                  await ask(t("Xóa danh mục và toàn bộ mã trong danh mục này?"))
                )
                  save();
              }}
            >
              <Trash2 size={15} />
              {t("Xóa danh mục")}
            </button>
          )}
          <button type="button" disabled={busy} onClick={close}>
            {t("Hủy")}
          </button>
          <button className="primary" disabled={!valid || busy}>
            {adding ? t("Thêm") + " (" + items.length + ")" : t("Lưu")}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
