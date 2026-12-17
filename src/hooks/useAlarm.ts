import { useEffect, useRef, useState } from "react";

// Loop on the audio clock so a throttled page timer can't stretch the gaps.
function chime(ctx: AudioContext, loop: boolean) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (const start of [0, 0.32]) {
    for (let i = 0; i < ctx.sampleRate; i++) {
      const t = i / ctx.sampleRate;
      const phase = 2 * Math.PI * 988 * t;
      samples[Math.round(start * ctx.sampleRate) + i] +=
        Math.min(1, t * 200) *
        Math.exp(-7 * t) *
        (0.32 * Math.sin(phase) + 0.08 * Math.sin(phase * 2.01));
    }
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = loop;
  source.connect(ctx.destination);
  source.start();
  return source;
}

export function useAlarm(active: boolean, listen = true) {
  const audio = useRef<AudioContext | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  function enable() {
    try {
      const ctx = (audio.current ??= new AudioContext());
      ctx.onstatechange = () => setReady(ctx.state === "running");
      if (ctx.state !== "running")
        void ctx.resume().catch(() => setFailed(true));
      setReady(ctx.state === "running");
      setFailed(false);
      return ctx;
    } catch {
      setFailed(true);
    }
  }
  useEffect(() => {
    if (!listen) {
      setReady(false);
      setFailed(false);
      return;
    }
    function unlock() {
      if (audio.current?.state !== "running") enable();
    }
    window.addEventListener("click", unlock, true);
    window.addEventListener("keydown", unlock, true);
    return () => {
      window.removeEventListener("click", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      if (audio.current) {
        audio.current.onstatechange = null;
        void audio.current.close();
        audio.current = null;
      }
    };
  }, [listen]);
  useEffect(() => {
    if (!active || !ready || !audio.current) return;
    const sound = chime(audio.current, true);
    return () => sound.stop();
  }, [active, ready]);
  function test() {
    const ctx = enable();
    if (ctx && !active) chime(ctx, false);
  }
  return { ready, failed, test, enable };
}
