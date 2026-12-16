"use client";

import { useRef, useState } from "react";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

interface AudioPlayerProps {
  src: string;
  /** Seconds — shown immediately, before the audio file's own metadata has loaded. */
  duration?: number;
  transcript?: string[];
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4.5v15l13-7.5z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z" />
    </svg>
  );
}

/**
 * A reusable audio player for future recorded devotionals — play/pause,
 * seek, playback speed, duration, a transcript toggle, and accessible
 * controls (every control is a real <button>/<input type="range">,
 * properly labeled, so it's keyboard-operable with no extra work).
 * Never autoplays: the underlying <audio> element has no `autoPlay`
 * attribute and nothing here ever calls .play() except the visitor's
 * own click. The caller (DevotionalReader.tsx) only renders this when
 * a devotional actually has an audioUrl — there's no "disabled" or
 * placeholder state here on purpose.
 */
export default function AudioPlayer({ src, duration: fallbackDuration, transcript }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(fallbackDuration ?? 0);
  const [rate, setRate] = useState(1);
  const [showTranscript, setShowTranscript] = useState(false);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play();
    else audio.pause();
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const next = Number(e.target.value);
    setCurrentTime(next);
    if (audioRef.current) audioRef.current.currentTime = next;
  }

  function changeRate(next: number) {
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  const hasTranscript = Boolean(transcript && transcript.length > 0);

  return (
    <div className="rounded-sm border border-charcoal/10 bg-ivory-deep/60 px-5 py-5 sm:px-6">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        className="hidden"
      />

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause" : "Play"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-ivory transition-colors hover:bg-forest-light"
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>

        <div className="flex-1">
          <label htmlFor="audio-seek" className="sr-only">
            Seek
          </label>
          <input
            id="audio-seek"
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            className="w-full accent-forest"
          />
          <div className="mt-1 flex justify-between font-sans text-[0.65rem] text-charcoal/50">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <label htmlFor="audio-speed" className="sr-only">
          Playback speed
        </label>
        <select
          id="audio-speed"
          value={rate}
          onChange={(e) => changeRate(Number(e.target.value))}
          className="shrink-0 rounded-full border border-charcoal/20 bg-white/60 px-2 py-1.5 font-sans text-xs text-charcoal outline-none focus:border-forest"
        >
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </div>

      {hasTranscript && (
        <div className="mt-4 border-t border-charcoal/10 pt-4">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            aria-expanded={showTranscript}
            className="font-sans text-xs font-semibold tracking-[0.1em] text-charcoal/60 transition-colors hover:text-forest"
          >
            {showTranscript ? "HIDE TRANSCRIPT" : "SHOW TRANSCRIPT"}
          </button>
          {showTranscript && (
            <div className="mt-3 space-y-3 font-serif text-sm leading-relaxed text-charcoal/80">
              {transcript!.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
