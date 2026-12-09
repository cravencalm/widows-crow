"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { FaPlay, FaPause, FaStepForward, FaStepBackward, FaVolumeUp } from "react-icons/fa";
import type { PublicTrack } from "@/lib/data";

type Ctx = {
  current: PublicTrack | null;
  playing: boolean;
  playTrack: (t: PublicTrack, queue?: PublicTrack[]) => void;
  toggle: () => void;
};

const PlayerContext = createContext<Ctx | null>(null);

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}

const fmt = (s: number) =>
  isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00";

export function PlayerProvider({
  children,
  defaultTrack = null,
  defaultQueue = [],
}: {
  children: React.ReactNode;
  defaultTrack?: PublicTrack | null;
  defaultQueue?: PublicTrack[];
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<PublicTrack[]>(defaultQueue);
  const [current, setCurrent] = useState<PublicTrack | null>(defaultTrack);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [vol, setVol] = useState(0.8);

  const playTrack = useCallback((t: PublicTrack, q?: PublicTrack[]) => {
    const a = audio.current;
    if (!a) return;
    if (q) setQueue(q);
    if (current?.id !== t.id || !a.getAttribute("src")) {
      a.src = t.src;
      setCurrent(t);
      setTime(0);
    }
    a.play().catch(() => setPlaying(false));
  }, [current]);

  const toggle = useCallback(() => {
    const a = audio.current;
    if (!a || !current) return;
    if (!a.getAttribute("src")) a.src = current.src;
    if (a.paused) a.play().catch(() => setPlaying(false)); else a.pause();
  }, [current]);

  const step = (dir: 1 | -1) => {
    if (!current || queue.length === 0) return;
    const i = queue.findIndex((t) => t.id === current.id);
    playTrack(queue[(i + dir + queue.length) % queue.length]);
  };

  useEffect(() => { if (audio.current) audio.current.volume = vol; }, [vol]);

  return (
    <PlayerContext.Provider value={{ current, playing, playTrack, toggle }}>
      {children}
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onEnded={() => step(1)}
      />
      <div className={`player${current ? "" : " idle"}`} role="region" aria-label="Music player">
        <div className="container player-inner">
          <div className="p-meta">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current?.cover ?? "/logo.png"} alt="" />
            <div style={{ minWidth: 0 }}>
              <div className="t-title">
                {current?.title ?? "Choose a track"}
                {playing && <span className="player-eq" aria-hidden><span /><span /><span /></span>}
              </div>
              <small>Widow&apos;s Crow</small>
            </div>
          </div>
          <div className="p-controls">
            <button id="player-prev" className="icon-btn" onClick={() => step(-1)} aria-label="Previous" disabled={!current}><FaStepBackward size={12} /></button>
            <button id="player-toggle" className="icon-btn big" onClick={toggle} aria-label={playing ? "Pause" : "Play"} disabled={!current}>
              {playing ? <FaPause size={14} /> : <FaPlay size={14} style={{ marginLeft: 2 }} />}
            </button>
            <button id="player-next" className="icon-btn" onClick={() => step(1)} aria-label="Next" disabled={!current}><FaStepForward size={12} /></button>
          </div>
          <div className="p-progress">
            <span>{fmt(time)}</span>
            <input
              type="range" min={0} max={dur || 0} step={0.1} value={time} aria-label="Seek"
              onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value); }}
            />
            <span>{fmt(dur)}</span>
          </div>
          <div className="p-vol">
            <FaVolumeUp size={14} />
            <input type="range" min={0} max={1} step={0.01} value={vol} aria-label="Volume" onChange={(e) => setVol(Number(e.target.value))} />
          </div>
        </div>
      </div>
    </PlayerContext.Provider>
  );
}
