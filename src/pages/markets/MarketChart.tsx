import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  type IChartApi,
} from "lightweight-charts";
import { useLanguage } from "@/i18n";
import { loadHistory } from "@/repositories/marketRepository";
import {
  weeklyCandles,
  type MarketHistory,
  type Instrument,
} from "@/utils/markets";
import s from "./chart.module.css";

const up = "#23b397",
  down = "#f05263";

function reset(chart: IChartApi, count: number) {
  const scale = chart.timeScale();
  const visible = Math.min(count, Math.max(30, Math.floor(scale.width() / 7)));
  scale.setVisibleLogicalRange({ from: count - visible, to: count + 3 });
}

export default function MarketChart({
  item,
  close,
}: {
  item: Instrument;
  close: () => void;
}) {
  const { t, locale } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const api = useRef<IChartApi | null>(null);
  const [history, setHistory] = useState<MarketHistory | null>();
  const [attempt, retry] = useState(0);
  const [weekly, setWeekly] = useState(false);
  const [hover, setHover] = useState<number>();
  const [nearStart, setNearStart] = useState(false);
  const [older, setOlder] = useState<"idle" | "loading" | "error" | "end">(
    "idle",
  );
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadHistory(item.symbol, signal).then(
      (data) => {
        if (!signal.aborted) setHistory(data);
      },
      () => {
        if (!signal.aborted) setHistory(null);
      },
    );
    return () => controller.abort();
  }, [item.symbol, attempt]);

  const before = history?.candles[0]?.time;
  useEffect(() => {
    if (!nearStart || !before || older !== "idle") return;
    setOlder("loading");
  }, [nearStart, before, older]);

  useEffect(() => {
    if (older !== "loading" || !before) return;
    const controller = new AbortController();
    const { signal } = controller;
    loadHistory(item.symbol, signal, before).then(
      ({ candles }) => {
        if (signal.aborted) return;
        if (!candles.length) {
          setOlder("end");
          return;
        }
        setNearStart(false);
        setHistory(
          (current) =>
            current && {
              ...current,
              candles: [...candles, ...current.candles],
            },
        );
        setOlder("idle");
      },
      () => {
        if (!signal.aborted) setOlder("error");
      },
    );
    return () => controller.abort();
  }, [before, older, item.symbol]);

  const bars = useMemo(() => {
    const days = history?.candles ?? [];
    const candles = weekly ? weeklyCandles(days) : days;
    return candles.map((bar, i) => {
      const window = candles.slice(Math.max(0, i - 19), i + 1);
      const average =
        window.length === 20 && window.every((b) => b.volume != null)
          ? window.reduce((total, b) => total + b.volume!, 0) / 20
          : null;
      return { ...bar, average };
    });
  }, [history, weekly]);
  const volume = bars.some((b) => (b.volume ?? 0) > 0);
  const ready = bars.length >= 2;
  const update = useRef<((data: typeof bars) => void) | null>(null);
  const latest = bars.at(-1);
  const magnitude = Math.abs(latest?.close ?? 0);
  const decimals = Math.max(
    history?.decimals ?? 2,
    magnitude > 0 && magnitude < 0.01
      ? Math.min(12, 2 - Math.floor(Math.log10(magnitude)))
      : 0,
  );
  useEffect(() => {
    if (!plot.current || !ready) return;
    const grid = { color: "#293345" };
    const chart = createChart(plot.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "#131722" },
        textColor: "#bcc5d4",
        fontSize: 11,
        panes: { separatorColor: "#435066" },
      },
      grid: { vertLines: grid, horzLines: grid },
      crosshair: { mode: CrosshairMode.Normal },
      localization: { locale },
      timeScale: { borderColor: "#354156", minBarSpacing: 0.3 },
      rightPriceScale: { borderColor: "#354156" },
    });
    api.current = chart;
    const prices = chart.addSeries(CandlestickSeries, {
      upColor: up,
      downColor: down,
      wickUpColor: up,
      wickDownColor: down,
      borderVisible: false,
      priceFormat: {
        type: "price",
        precision: decimals,
        minMove: 10 ** -decimals,
      },
    });
    let updateVolume: ((data: typeof bars) => void) | undefined;
    if (volume) {
      const options = {
        priceFormat: { type: "volume" as const },
        priceLineVisible: false,
        lastValueVisible: false,
      };
      const histogram = chart.addSeries(HistogramSeries, options, 1);
      const average = chart.addSeries(
        LineSeries,
        { ...options, color: "#3eaaff", lineWidth: 2 },
        1,
      );
      updateVolume = (bars) => {
        histogram.setData(
          bars.map((b) => ({
            time: b.time,
            value: b.volume ?? 0,
            color: (b.close >= b.open ? up : down) + "88",
          })),
        );
        average.setData(
          bars.map((b) =>
            b.average == null
              ? { time: b.time }
              : { time: b.time, value: b.average },
          ),
        );
      };
      chart.panes()[0].setStretchFactor(3);
    }
    chart.subscribeCrosshairMove(({ logical }) =>
      setHover(logical == null ? undefined : Math.round(logical)),
    );
    const scale = chart.timeScale();
    let count = 0;
    scale.subscribeVisibleLogicalRangeChange((range) => {
      setNearStart(range != null && range.from <= 15);
    });
    update.current = (data) => {
      const view = count ? scale.getVisibleLogicalRange() : null;
      const added = data.length - count;
      count = data.length;
      prices.setData(data);
      updateVolume?.(data);
      if (view) {
        // Logical indices shift when older bars are inserted on the left.
        scale.setVisibleLogicalRange({
          from: view.from + added,
          to: view.to + added,
        });
        setHover((i) => (i == null ? undefined : i + added));
        setNearStart(view.from + added <= 15);
      } else reset(chart, count);
    };
    return () => {
      update.current = null;
      api.current = null;
      chart.remove();
    };
  }, [ready, weekly, decimals, locale, volume]);

  useEffect(() => {
    update.current?.(bars);
  }, [bars, locale, decimals, volume]);

  function zoom(factor: number) {
    const scale = api.current?.timeScale();
    const view = scale?.getVisibleLogicalRange();
    if (!scale || !view) return;
    const width = Math.min(
      bars.length + 4,
      Math.max(6, (view.to - view.from) * factor),
    );
    const to = Math.min(bars.length + 3, Math.max(width - 1, view.to));
    scale.setVisibleLogicalRange({ from: to - width, to });
  }
  const index = hover != null && bars[hover] ? hover : bars.length - 1;
  const bar = bars[index];
  const previous = bars[index - 1]?.close;
  const change = previous ? (bar.close - previous) / Math.abs(previous) : null;
  const compact = (n: number | null) =>
    n?.toLocaleString(locale, {
      notation: "compact",
      maximumFractionDigits: 2,
    }) ?? "—";
  return (
    <dialog
      ref={dialog}
      className={s.modal}
      aria-label={t("Biểu đồ nến") + " · " + item.symbol}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className={s.body}>
        <div className={s.tools}>
          <div className={s.title}>
            <strong>
              {item.symbol}{" "}
              {history?.currency && <small>· {history.currency}</small>}
            </strong>
            {item.name !== item.symbol && <span>{item.name}</span>}
          </div>
          {[false, true].map((w) => (
            <button
              key={String(w)}
              aria-label={w ? t("Nến tuần") : t("Nến ngày")}
              aria-pressed={weekly === w}
              onClick={() => {
                setHover(undefined);
                setWeekly(w);
              }}
            >
              {w ? "1W" : "1D"}
            </button>
          ))}
          <button
            disabled={!ready}
            aria-label={t("Thu nhỏ biểu đồ")}
            onClick={() => zoom(1.4)}
          >
            <Minus size={17} />
          </button>
          <button
            disabled={!ready}
            aria-label={t("Phóng to biểu đồ")}
            onClick={() => zoom(1 / 1.4)}
          >
            <Plus size={17} />
          </button>
          <button
            disabled={!ready}
            aria-label={t("Đặt lại biểu đồ")}
            onClick={() => api.current && reset(api.current, bars.length)}
          >
            <RotateCcw size={16} />
          </button>
          <button aria-label={t("Đóng")} onClick={close}>
            <X size={19} />
          </button>
        </div>
        {ready ? (
          <>
            <div
              className={s.legend}
              style={{ color: bar.close >= bar.open ? up : down }}
            >
              <span>{bar.time}</span>
              {(["open", "high", "low", "close"] as const).map((k) => (
                <b key={k}>
                  <span>{k[0].toUpperCase()} </span>
                  {bar[k].toFixed(decimals)}
                </b>
              ))}
              {change != null && (
                <b style={{ color: change >= 0 ? up : down }}>
                  {change.toLocaleString(locale, {
                    style: "percent",
                    signDisplay: "exceptZero",
                    minimumFractionDigits: 2,
                  })}
                </b>
              )}
              {volume && (
                <>
                  <b>
                    <span>{t("Khối lượng")} </span>
                    {compact(bar.volume)}
                  </b>
                  <b style={{ color: "#3eaaff" }}>
                    SMA20 {compact(bar.average)}
                  </b>
                </>
              )}
            </div>
            <div className={s.plot} ref={plot} />
          </>
        ) : (
          <div className={s.message} role="status">
            {history === undefined ? (
              t("Đang tải…")
            ) : history === null ? (
              <>
                {t("Chưa tải được biểu đồ.")}
                <button
                  onClick={() => {
                    setHistory(undefined);
                    retry(attempt + 1);
                  }}
                >
                  {t("Thử lại")}
                </button>
              </>
            ) : (
              t("Không có dữ liệu biểu đồ cho mã này.")
            )}
          </div>
        )}
        <div className={s.credit}>
          <span role="status">
            {older === "loading" && t("Đang tải thêm lịch sử…")}
            {older === "end" && nearStart && t("Đã hết dữ liệu lịch sử.")}
            {older === "error" && (
              <button onClick={() => setOlder("loading")}>
                {t("Tải lại lịch sử")}
              </button>
            )}
          </span>
          Yahoo Finance · Lightweight Charts™ © TradingView, Inc.
        </div>
      </div>
    </dialog>
  );
}
