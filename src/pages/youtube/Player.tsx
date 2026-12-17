import { useLanguage } from "@/i18n";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Video } from "@/utils/youtube";

type PlayerInstance = {
  loadVideoById(id: string): void;
  destroy(): void;
};
type YouTubeAPI = {
  Player: new (
    frame: HTMLIFrameElement,
    options: {
      events: {
        onReady(): void;
        onStateChange(event: { data: number }): void;
      };
    },
  ) => PlayerInstance;
  PlayerState: { PLAYING: number; ENDED: number };
};

let loading: Promise<YouTubeAPI> | undefined;
function loadApi() {
  const host = window as Window & {
    YT?: YouTubeAPI;
    onYouTubeIframeAPIReady?: () => void;
  };
  if (host.YT?.Player) return Promise.resolve(host.YT);
  return (loading ??= new Promise<YouTubeAPI>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    host.onYouTubeIframeAPIReady = () => resolve(host.YT!);
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject();
    };
    document.head.append(script);
  }));
}

function embedUrl(id: string) {
  const params = new URLSearchParams({
    autoplay: "1",
    enablejsapi: "1",
    origin: location.origin,
  });
  return "https://www.youtube.com/embed/" + id + "?" + params;
}

export default function Player({
  video,
  onEnded,
}: {
  video: Video;
  onEnded: () => void;
}) {
  const { t } = useLanguage();
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState<PlayerInstance>();
  const loaded = useRef("");
  const armed = useRef(false);
  const ended = useEffectEvent(() => {
    if (loaded.current === video.id) onEnded();
  });
  const initialVideo = useEffectEvent(() => video);

  useEffect(() => {
    const root = container.current!;
    const first = initialVideo();
    const frame = document.createElement("iframe");
    frame.title = first.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = embedUrl(first.id);
    root.append(frame);
    loaded.current = first.id;
    let active = true;
    let instance: PlayerInstance | undefined;
    const timeout = window.setTimeout(() => setFailed(true), 12000);
    loadApi()
      .then((api) => {
        if (!active) return;
        instance = new api.Player(frame, {
          events: {
            onReady() {
              if (!active) return;
              window.clearTimeout(timeout);
              setFailed(false);
              setReady(instance);
            },
            onStateChange({ data }) {
              if (!active) return;
              if (data === api.PlayerState.PLAYING) armed.current = true;
              if (data === api.PlayerState.ENDED && armed.current) {
                armed.current = false;
                ended();
              }
            },
          },
        });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      instance?.destroy();
      root.replaceChildren();
    };
  }, []);

  useEffect(() => {
    const frame = container.current?.querySelector("iframe");
    if (!frame) return;
    frame.title = video.title;
    if (loaded.current === video.id) return;
    if (!ready && !failed) return;
    loaded.current = video.id;
    armed.current = false;
    if (ready) ready.loadVideoById(video.id);
    else frame.src = embedUrl(video.id);
  }, [ready, failed, video.id, video.title]);

  return (
    <>
      <div ref={container} />
      {failed && (
        <small>
          {t(
            "Không tải được chế độ tự phát tiếp. Bạn vẫn có thể chọn video khác.",
          )}
        </small>
      )}
    </>
  );
}
