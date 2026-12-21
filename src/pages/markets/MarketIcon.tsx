import { memo, useState } from "react";
import {
  ChartNoAxesCombined,
  Droplet,
  Flame,
  Gem,
  Package,
  Wheat,
} from "lucide-react";
import { marketImages } from "@/utils/markets";
import s from "./index.module.css";

function fallback(symbol: string) {
  if (symbol.startsWith("^")) return <ChartNoAxesCombined />;
  if (symbol.endsWith("=F")) {
    switch (symbol) {
      case "GC=F":
        return <Gem color="#b57a0b" />;
      case "SI=F":
        return <Gem />;
      case "CL=F":
      case "BZ=F":
        return <Droplet />;
      case "NG=F":
        return <Flame />;
      case "ZW=F":
      case "ZC=F":
        return <Wheat />;
      default:
        return <Package />;
    }
  }
  return symbol.slice(0, 2);
}

export default memo(function MarketIcon({ symbol }: { symbol: string }) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const images = status === "failed" ? [] : marketImages(symbol);
  const loadingLogo =
    status === "loading" &&
    images.length === 1 &&
    images[0].startsWith("https:");
  return (
    <span aria-hidden="true" className={s.marketIcon}>
      {(!images.length || loadingLogo) && fallback(symbol)}
      {images.map((src, i) => (
        <img
          key={i}
          src={src}
          alt=""
          style={loadingLogo ? { visibility: "hidden" } : undefined}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={loadingLogo ? () => setStatus("ready") : undefined}
          onError={() => setStatus("failed")}
        />
      ))}
    </span>
  );
});
