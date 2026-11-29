"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clearRounds, loadRounds, saveRound, type Round } from "../lib/rounds";
import {
  CameraIcon,
  CheckIcon,
  ChevronIcon,
  CrossIcon,
  NewRoundIcon,
  PlayIcon,
  RetryIcon,
  TrashIcon,
} from "./icons";

const TAKE_MS = 5000;
const FRAME_TIMES = [600, 1850, 3100, 4350];
const CAMERA_PREF = "charades.camera";

type Phase = "idle" | "recording" | "guessing" | "error";

function readPref(): string {
  try {
    return localStorage.getItem(CAMERA_PREF) ?? "";
  } catch {
    return "";
  }
}

function writePref(id: string) {
  try {
    localStorage.setItem(CAMERA_PREF, id);
  } catch {
    /* preference is a convenience only */
  }
}

function grabFrame(video: HTMLVideoElement): string | null {
  const { videoWidth: w, videoHeight: h } = video;
  if (!w || !h) return null;
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 240;
  const scale = Math.max(320 / w, 240 / h);
  const sw = 320 / scale;
  const sh = 240 / scale;
  canvas.getContext("2d")?.drawImage(video, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 320, 240);
  return canvas.toDataURL("image/jpeg", 0.72);
}

function clock(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Replay({ src }: { src: string | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const step = () => {
      const v = videoRef.current;
      if (v && barRef.current) {
        const length = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : TAKE_MS / 1000;
        barRef.current.style.transform = `scaleX(${Math.min(1, v.currentTime / length)})`;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  function toggle() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  }

  return (
    <button type="button" className="replay" onClick={toggle} aria-label={playing ? "Pause clip" : "Play clip"}>
      <video
        ref={videoRef}
        src={src ?? undefined}
        autoPlay
        loop
        muted
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {!playing && (
        <span className="replay-play" aria-hidden="true">
          <PlayIcon size={30} />
        </span>
      )}
      <span ref={barRef} className="replay-progress" aria-hidden="true" />
    </button>
  );
}

export default function Charades() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [camError, setCamError] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [remaining, setRemaining] = useState(TAKE_MS);
  const [liveFrames, setLiveFrames] = useState<string[]>([]);
  const [liveId, setLiveId] = useState<string | null>(null);
  const [flash, setFlash] = useState(0);

  const [rounds, setRounds] = useState<Round[]>([]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [pending, setPending] = useState<Round | null>(null);
  const [storageOk, setStorageOk] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);

  const busy = phase === "recording" || phase === "guessing";

  const startCamera = useCallback(async (id?: string): Promise<{ cams: MediaDeviceInfo[]; current: string } | null> => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) {
      setCamError("This browser can't record video.");
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { ...(id ? { deviceId: { exact: id } } : {}), width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
      const current = stream.getVideoTracks()[0]?.getSettings().deviceId ?? "";
      setDevices(cams);
      setDeviceId(current);
      setCamError(null);
      return { cams, current };
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      if (id && name !== "NotAllowedError") return startCamera();
      setCamError(name === "NotAllowedError" ? "Camera blocked. Allow access, then retry." : "No camera found.");
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = readPref();
      const first = await startCamera(saved || undefined);
      if (!first || cancelled || saved) return;
      const preferred = first.cams.find((c) => /c922|logitech/i.test(c.label));
      if (preferred && preferred.deviceId !== first.current) await startCamera(preferred.deviceId);
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [startCamera]);

  useEffect(() => {
    loadRounds()
      .then(setRounds)
      .catch(() => setStorageOk(false));
  }, []);

  useEffect(() => {
    if (!confirmClear) return;
    const t = window.setTimeout(() => setConfirmClear(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirmClear]);

  const focus = pending ?? rounds.find((r) => r.id === focusId) ?? null;
  const focusVideo = focus?.video;
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!focusVideo) {
      setVideoUrl(null);
      return;
    }
    const url = URL.createObjectURL(focusVideo);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [focusVideo]);

  async function requestGuess(round: Round) {
    setPhase("guessing");
    try {
      const body = new FormData();
      body.append("video", round.video, round.video.type.includes("mp4") ? "take.mp4" : "take.webm");
      const res = await fetch("/api/guess", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { guess?: string; error?: string };
      if (!res.ok || !json.guess) throw new Error(json.error ?? `HTTP ${res.status}`);
      const done: Round = { ...round, guess: json.guess };
      setRounds((rs) => [done, ...rs]);
      setPending(null);
      setFocusId(done.id);
      setPhase("idle");
      saveRound(done).catch(() => setStorageOk(false));
    } catch (e) {
      console.error("Guess failed:", e);
      setPhase("error");
    }
  }

  async function record() {
    const stream = streamRef.current;
    const video = videoRef.current;
    if (!stream || !video || busy) return;

    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].find((t) =>
      MediaRecorder.isTypeSupported(t),
    );
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    setPhase("recording");
    setFocusId(null);
    setPending(null);
    setLiveId(null);
    setLiveFrames([]);

    const frames: string[] = [];
    const frameTimers = FRAME_TIMES.map((t) =>
      window.setTimeout(() => {
        const frame = grabFrame(video);
        if (!frame) return;
        frames.push(frame);
        setLiveFrames([...frames]);
        setFlash((n) => n + 1);
      }, t),
    );
    const started = performance.now();
    const tick = window.setInterval(() => setRemaining(Math.max(0, TAKE_MS - (performance.now() - started))), 100);

    recorder.start();
    await wait(TAKE_MS);
    recorder.stop();
    await stopped;
    window.clearInterval(tick);
    frameTimers.forEach((t) => window.clearTimeout(t));
    setRemaining(TAKE_MS);

    const round: Round = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      guess: "",
      verdict: null,
      video: new Blob(chunks, { type: recorder.mimeType || mimeType || "video/webm" }),
      frames,
    };
    setPending(round);
    setLiveId(round.id);
    await requestGuess(round);
  }

  function mark(id: string, verdict: "correct" | "wrong") {
    const target = rounds.find((r) => r.id === id);
    if (!target) return;
    const next: Round = { ...target, verdict: target.verdict === verdict ? null : verdict };
    setRounds((rs) => rs.map((r) => (r.id === id ? next : r)));
    saveRound(next).catch(() => setStorageOk(false));
  }

  function newRound() {
    setFocusId(null);
    setPending(null);
    setLiveId(null);
    setLiveFrames([]);
    setPhase("idle");
  }

  async function clearHistory() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    await clearRounds().catch(() => setStorageOk(false));
    setRounds([]);
    newRound();
  }

  function selectRound(id: string) {
    setPending(null);
    setPhase("idle");
    setFocusId(id);
    if (id !== liveId) {
      setLiveId(null);
      setLiveFrames([]);
    }
  }

  const marked = rounds.filter((r) => r.verdict).length;
  const correct = rounds.filter((r) => r.verdict === "correct").length;
  const isPending = !!pending && focus === pending;
  const seconds = Math.ceil(remaining / 1000);
  const liveRound = liveId ? (pending?.id === liveId ? pending : rounds.find((r) => r.id === liveId)) : null;

  return (
    <div className="app">
      <header className="bar">
        <h1 className="brand">Charades</h1>
        <label className="cam">
          <span className="sr-only">Camera</span>
          <CameraIcon size={18} />
          <select
            value={deviceId}
            disabled={!devices.length || busy}
            onChange={(e) => {
              writePref(e.target.value);
              startCamera(e.target.value);
            }}
          >
            {devices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Camera ${i + 1}`}
              </option>
            ))}
          </select>
          <ChevronIcon size={16} />
        </label>
        <p className="score">
          <CheckIcon size={18} />
          <span aria-hidden="true">
            {correct}/{marked}
          </span>
          <span className="sr-only">
            {correct} correct of {marked} marked
          </span>
        </p>
        <button
          className={confirmClear ? "ghost danger" : "ghost"}
          onClick={clearHistory}
          disabled={!rounds.length || busy}
        >
          <TrashIcon size={18} />
          <span className="ghost-label">{confirmClear ? "Delete all" : "Clear history"}</span>
        </button>
      </header>

      <main className="stage">
        <section className="booth" aria-label="Camera" data-phase={phase}>
          <div className="feed">
            <video ref={videoRef} autoPlay muted playsInline aria-label="Live camera" />
            {phase === "recording" && <span className="rec">REC</span>}
            {flash > 0 && <span key={flash} className="flash" aria-hidden="true" />}
            {camError && (
              <div className="feed-msg">
                <p>{camError}</p>
                <button className="pill" onClick={() => startCamera(deviceId || undefined)}>
                  <RetryIcon size={18} />
                  Retry
                </button>
              </div>
            )}
          </div>
          <div className="strip">
            <ol className="frames" aria-label="This take">
              {FRAME_TIMES.map((t, i) => (
                <li key={t}>{liveFrames[i] && <img src={liveFrames[i]} alt="" />}</li>
              ))}
            </ol>
            <p className="strip-stamp">
              {liveRound?.guess && (
                <>
                  <span className="strip-guess">{liveRound.guess}</span>
                  <span className="strip-time">{clock(liveRound.createdAt)}</span>
                </>
              )}
            </p>
          </div>
          <div className="controls">
            <button className="record" onClick={record} disabled={!!camError || busy}>
              <span className="dot" aria-hidden="true" />
              {phase === "recording" ? "Recording" : "Record"}
            </button>
            <span className="timer" role="timer" aria-live="off">
              00:0{seconds}
            </span>
          </div>
        </section>

        <section className="card" aria-label="Round">
          {focus ? (
            <>
              <Replay key={videoUrl ?? "none"} src={videoUrl} />
              {isPending && phase === "error" ? (
                <div className="err" role="alert">
                  <p>Gemini didn&apos;t answer.</p>
                  <button className="pill dark" onClick={() => pending && requestGuess(pending)}>
                    <RetryIcon size={18} />
                    Try again
                  </button>
                </div>
              ) : (
                <>
                  <p className={isPending ? "guess guessing" : "guess"} aria-live="polite">
                    {isPending ? "Guessing" : focus.guess}
                  </p>
                  <p className="stamp">{clock(focus.createdAt)}</p>
                  <div className="verdicts">
                    <button
                      className="verdict correct"
                      aria-pressed={focus.verdict === "correct"}
                      disabled={isPending}
                      onClick={() => mark(focus.id, "correct")}
                    >
                      <CheckIcon />
                      Correct
                    </button>
                    <button
                      className="verdict wrong"
                      aria-pressed={focus.verdict === "wrong"}
                      disabled={isPending}
                      onClick={() => mark(focus.id, "wrong")}
                    >
                      <CrossIcon />
                      Wrong
                    </button>
                  </div>
                </>
              )}
              <button className="new" onClick={newRound} disabled={phase === "recording" || phase === "guessing"}>
                <NewRoundIcon size={18} />
                New round
              </button>
            </>
          ) : (
            <p className="empty">Record a 5-second action.</p>
          )}
        </section>
      </main>

      <section className="history" aria-labelledby="history-title">
        <div className="history-head">
          <h2 id="history-title">History</h2>
          <span className="count">{rounds.length}</span>
        </div>
        {rounds.length === 0 ? (
          <p className="empty">No rounds yet.</p>
        ) : (
          <ul className="strips">
            {rounds.map((r) => (
              <li key={r.id}>
                <button
                  className="mini"
                  data-verdict={r.verdict ?? "none"}
                  aria-current={r.id === focusId ? "true" : undefined}
                  disabled={busy}
                  onClick={() => selectRound(r.id)}
                  aria-label={`${r.guess}, ${clock(r.createdAt)}, ${r.verdict ?? "unmarked"}`}
                >
                  <span className="mini-frames">
                    {r.frames.slice(0, 4).map((f, i) => (
                      <img key={i} src={f} alt="" />
                    ))}
                  </span>
                  <span className="mini-cap">
                    <span className="mini-guess">{r.guess}</span>
                    <span className="mini-time">{clock(r.createdAt)}</span>
                  </span>
                  {r.verdict && (
                    <span className="badge" aria-hidden="true">
                      {r.verdict === "correct" ? <CheckIcon size={14} /> : <CrossIcon size={14} />}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
        {!storageOk && <p className="note">History can&apos;t be saved in this browser.</p>}
      </section>
    </div>
  );
}
