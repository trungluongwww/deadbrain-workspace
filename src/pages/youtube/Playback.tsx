import { useLanguage } from "@/i18n";
import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Maximize2, X, ArrowLeftRight } from "lucide-react";
import { youtube } from "@/config/navigation";
import {
  nextVideo,
  filterVideos,
  type Video,
  type Library,
} from "@/utils/youtube";
import Player from "./Player";
import s from "./index.module.css";

function usePlaybackState() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [playing, setPlaying] = useState("");
  const [selected, setSelected] = useState("all");
  const [search, setSearch] = useState("");
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const current = videos.find((v) => v.id === playing);
  const visible = filterVideos(videos, selected, search);
  const updateLibrary = useCallback(({ videos: items, albums }: Library) => {
    setVideos(items);
    setPlaying((id) => (items.some((v) => v.id === id) ? id : ""));
    setSelected((id) =>
      id === "none" || albums.some((a) => a.id === id) ? id : "all",
    );
  }, []);
  return {
    current,
    playing,
    setPlaying,
    selected,
    setSelected,
    search,
    setSearch,
    visible,
    next: nextVideo(visible, playing),
    slot,
    setSlot,
    updateLibrary,
  };
}
const PlaybackContext = createContext<ReturnType<
  typeof usePlaybackState
> | null>(null);
export function usePlayback() {
  const value = useContext(PlaybackContext);
  if (!value) throw Error("Missing PlaybackProvider");
  return value;
}
export function PlaybackProvider({ children }: { children: ReactNode }) {
  const state = usePlaybackState();
  return (
    <PlaybackContext.Provider value={state}>
      {children}
      {state.current && <PersistentPlayer video={state.current} />}
    </PlaybackContext.Provider>
  );
}

function PersistentPlayer({ video }: { video: Video }) {
  const { t } = useLanguage();
  const { slot, next, setPlaying } = usePlayback();
  const panel = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(false);
  // Keep the iframe in the same DOM node across routes. Moving it would reload YouTube.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!slot || !el) return;
    const align = () => {
      const rect = slot.getBoundingClientRect();
      el.style.left = rect.left + window.scrollX + "px";
      el.style.top = rect.top + window.scrollY + "px";
      el.style.width = rect.width + "px";
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(slot);
    if (slot.parentElement?.parentElement)
      observer.observe(slot.parentElement.parentElement);
    window.addEventListener("resize", align);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", align);
      el.style.removeProperty("left");
      el.style.removeProperty("top");
      el.style.removeProperty("width");
    };
  }, [slot]);
  return (
    <div
      ref={panel}
      className={slot ? s.inlinePlayer : s.mini}
      data-left={left}
    >
      <Player
        video={video}
        onEnded={() => {
          if (next) setPlaying(next.id);
        }}
      />
      {!slot && (
        <div className={s.controls}>
          <Link href={youtube.href} title={t("Quay lại YouTube")}>
            <Maximize2 size={16} />
            <span>{video.title}</span>
          </Link>
          <button
            title={t("Đổi góc")}
            aria-label={t("Đổi góc trình phát")}
            onClick={() => setLeft(!left)}
          >
            <ArrowLeftRight size={16} />
          </button>
          <button
            title={t("Đóng")}
            aria-label={t("Đóng trình phát")}
            onClick={() => setPlaying("")}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
