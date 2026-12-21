import { useConfirm } from "@/components/ConfirmModal";
import { useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Plus,
  X,
  ChevronRight,
  Clock3,
} from "lucide-react";
import { useLanguage } from "@/i18n";
import { useMarketPrices } from "@/hooks/useMarketPrices";
import type { Instrument, Quote, Watchlist } from "@/utils/markets";
import MarketIcon from "./MarketIcon";
import dynamic from "next/dynamic";
import s from "./index.module.css";
type Column = "name" | "symbol" | keyof Omit<Quote, "currency" | "decimals">;
const MarketChart = dynamic(() => import("./MarketChart"), { ssr: false });

export default function Quotes({
  list,
  busy,
  add,
  remove,
  open,
  handle,
}: {
  list: Watchlist;
  busy: boolean;
  add: () => void;
  handle?: ReactNode;
} & (
  | { open: () => void; remove?: never }
  | { remove: (symbol: string) => void; open?: never }
)) {
  const { t, locale } = useLanguage();
  const ask = useConfirm();
  const [selected, setSelected] = useState<Instrument>();
  const card = useRef<HTMLDivElement>(null);
  const snapshot = useMarketPrices(list, open ? card : undefined);
  const [sort, setSort] = useState<{ key: Column; asc: boolean }>();
  const columns: [Column | "remove", string][] = open
    ? [
        ["symbol", t("Mã")],
        ["price", t("Giá")],
        ["percent", "%"],
        ["volume", t("KL")],
        ["status", t("Trạng thái")],
      ]
    : [
        ["name", t("Tài sản")],
        ["price", t("Mới nhất")],
        ["percent", "% " + t("Thay đổi")],
        ["change", t("Thay đổi")],
        ["open", t("Mở cửa")],
        ["high", t("Cao")],
        ["low", t("Thấp")],
        ["volume", t("Khối lượng")],
        ["time", t("Thời gian")],
        ["remove", t("Bỏ theo dõi")],
        ["status", t("Trạng thái")],
      ];
  const labels = Object.fromEntries(columns);
  const rows = list.items.map((item) => {
    const entry = snapshot?.prices[item.symbol];
    const stale = snapshot?.failed || entry?.stale;
    return {
      ...item,
      ...entry?.quote,
      stale,
      status: stale
        ? ("unknown" as const)
        : (entry?.quote?.status ?? "unknown"),
    };
  });
  if (sort)
    rows.sort((a, b) => {
      const left = a[sort.key],
        right = b[sort.key];
      if (left == null || right == null)
        return left == null ? (right == null ? 0 : 1) : -1;
      return (
        (sort.asc ? 1 : -1) *
        (typeof left === "string"
          ? left.localeCompare(String(right), locale)
          : left - Number(right))
      );
    });
  const changes = rows.flatMap((r) =>
    r.change == null || r.stale ? [] : [r.change],
  );
  const signed = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  });
  const compact = new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 2,
  });
  const date = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  function number(n?: number | null, decimals = 2, showSign = false) {
    if (n == null) return "—";
    const digits =
      n !== 0 && Math.abs(n) < 0.01
        ? Math.max(
            decimals,
            Math.min(12, 2 - Math.floor(Math.log10(Math.abs(n)))),
          )
        : decimals;
    return n.toLocaleString(locale, {
      minimumFractionDigits: Math.min(decimals, 2),
      maximumFractionDigits: digits,
      signDisplay: showSign ? "exceptZero" : "auto",
    });
  }
  return (
    <div
      ref={card}
      className={open ? s.card : undefined}
      data-watchlist={open ? list.id : undefined}
    >
      {open ? (
        <div className={s.cardTitle}>
          {handle}
          <button className={s.open} onClick={open}>
            <span>{list.name}</span>
            <ChevronRight size={14} />
          </button>
          <button
            disabled={busy || rows.length >= 50}
            aria-label={t("Thêm mã") + " · " + list.name}
            title={t("Thêm mã")}
            onClick={add}
          >
            <Plus size={16} />
          </button>
        </div>
      ) : (
        <div className={s.row}>
          <div className={s.counts}>
            <span className={s.up}>
              <ArrowUp size={15} />
              {changes.filter((c) => c > 0).length} {t("Tăng")}
            </span>
            <span className={s.down}>
              <ArrowDown size={15} />
              {changes.filter((c) => c < 0).length} {t("Giảm")}
            </span>
            <span>
              {changes.filter((c) => c === 0).length} {t("Đứng giá")}
            </span>
          </div>
          <button
            className="primary"
            onClick={add}
            disabled={busy || rows.length >= 50}
          >
            <Plus size={16} />
            {t("Thêm mã")}
          </button>
        </div>
      )}
      {rows.some((r) => r.stale) && (
        <p className={s.warning} role="status">
          {t("Một số giá chưa cập nhật được. Trang sẽ tự thử lại.")}
        </p>
      )}
      {!rows.length ? (
        <p className={s.empty}>{t("Thêm mã để theo dõi biến động.")}</p>
      ) : (
        <>
          <div className={s.table} data-view={open ? "card" : "detail"}>
            <table aria-label={list.name}>
              <thead>
                <tr>
                  {columns.map(([key, label]) =>
                    key === "remove" ? (
                      <th key={key} aria-label={label} />
                    ) : (
                      <th
                        key={key}
                        scope="col"
                        aria-sort={
                          sort?.key === key
                            ? sort.asc
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                      >
                        <button
                          aria-label={key === "status" ? label : undefined}
                          title={
                            key === "status"
                              ? t(
                                  "Trạng thái ước tính theo phiên giao dịch chính",
                                )
                              : undefined
                          }
                          onClick={() =>
                            setSort(
                              sort?.key !== key
                                ? { key, asc: key === "name" }
                                : sort.asc === (key === "name")
                                  ? { key, asc: !sort.asc }
                                  : undefined,
                            )
                          }
                        >
                          {key === "status" ? <Clock3 size={15} /> : label}
                          {sort?.key === key &&
                            (sort.asc ? (
                              <ArrowUp size={13} />
                            ) : (
                              <ArrowDown size={13} />
                            ))}
                        </button>
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const statusLabel =
                    r.status === "open"
                      ? t("Đang mở")
                      : r.status === "closed"
                        ? t("Đã đóng")
                        : t("Chưa rõ");
                  const tone =
                    r.change == null || r.change === 0
                      ? ""
                      : r.change > 0
                        ? s.up
                        : s.down;
                  const removeLabel = t("Bỏ theo dõi") + " · " + r.name;
                  return (
                    <tr
                      key={r.symbol}
                      title={[r.name, r.currency, r.time && date.format(r.time)]
                        .filter(Boolean)
                        .join(" · ")}
                    >
                      <th scope="row">
                        <button
                          className={s.instrument}
                          aria-haspopup="dialog"
                          onClick={() => setSelected(r)}
                        >
                          <MarketIcon symbol={r.symbol} />
                          <span>
                            <strong>{open ? r.symbol : r.name}</strong>
                            {!open && (
                              <small>
                                {[r.symbol, r.currency]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </small>
                            )}
                            {open && r.stale && (
                              <small>
                                {r.price == null
                                  ? t("Chưa có giá")
                                  : t("Giá cũ")}
                              </small>
                            )}
                          </span>
                        </button>
                      </th>
                      <td
                        data-label={labels.price}
                        className={open ? tone : undefined}
                      >
                        <b>{number(r.price, r.decimals)}</b>
                      </td>
                      <td data-label={labels.percent} className={tone}>
                        {r.percent == null ? (
                          "—"
                        ) : (
                          <span className={s.pill}>
                            {signed.format(r.percent)}%
                          </span>
                        )}
                      </td>
                      {!open && (
                        <>
                          <td data-label={labels.change} className={tone}>
                            {number(r.change, r.decimals, true)}
                          </td>
                          <td data-label={labels.open}>
                            {number(r.open, r.decimals)}
                          </td>
                          <td data-label={labels.high}>
                            {number(r.high, r.decimals)}
                          </td>
                          <td data-label={labels.low}>
                            {number(r.low, r.decimals)}
                          </td>
                        </>
                      )}
                      <td data-label={labels.volume}>
                        {r.volume ? compact.format(r.volume) : "—"}
                      </td>
                      {remove && (
                        <>
                          <td data-label={labels.time} className={s.date}>
                            {r.time ? (
                              <time dateTime={new Date(r.time).toISOString()}>
                                {date.format(r.time)}
                              </time>
                            ) : (
                              "—"
                            )}
                            {r.stale && (
                              <small>
                                {r.price == null
                                  ? t("Chưa có giá")
                                  : t("Giá cũ")}
                              </small>
                            )}
                          </td>
                          <td className={s.remove}>
                            <button
                              disabled={busy}
                              className={s.icon}
                              title={removeLabel}
                              aria-label={removeLabel}
                              onClick={async () => {
                                if (
                                  await ask(
                                    t("Bỏ theo dõi “") + r.name + "”?",
                                    t("Bỏ theo dõi"),
                                  )
                                )
                                  remove(r.symbol);
                              }}
                            >
                              <X size={15} />
                            </button>
                          </td>
                        </>
                      )}
                      <td
                        className={s.status}
                        title={statusLabel}
                        aria-label={statusLabel}
                      >
                        {r.status !== "unknown" && (
                          <Clock3
                            size={15}
                            strokeWidth={2.5}
                            data-status={r.status}
                            aria-hidden="true"
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!open && (
            <div className={s.source}>
              <span>
                Yahoo Finance · {t("Giá có thể trễ. Thời gian theo thiết bị.")}
              </span>
              <span role="status">
                {snapshot
                  ? t("Tự cập nhật theo phiên giao dịch")
                  : t("Đang lấy giá…")}
              </span>
            </div>
          )}
        </>
      )}
      {selected && (
        <MarketChart
          key={selected.symbol}
          item={selected}
          close={() => setSelected(undefined)}
        />
      )}
    </div>
  );
}
