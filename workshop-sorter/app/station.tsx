"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ago,
  formatDate,
  formatTime,
  grabJpeg,
  imageUrl,
  patchJson,
  postJson,
  storedImageAsDataUrl,
  useCamera,
  useWorkshop,
} from "../lib/client";
import { CATEGORIES, type IdentifyResult, type Item, type ScanResult } from "../lib/types";
import DetailsEditor from "./details-editor";
import {
  AlertIcon,
  CameraIcon,
  CheckIcon,
  ChevronIcon,
  PhoneIcon,
  PhotoIcon,
  PlusIcon,
  RetryIcon,
  ScanIcon,
} from "./icons";
import TopBar from "./top-bar";

type Mode = "scan" | "register";
type Draft = { name: string; category: string; description: string; details: string[] };
type Match = { item: Item; confidence: number };
type Phase =
  | { kind: "idle" }
  | { kind: "working"; image: string; mode: Mode; label?: string }
  | { kind: "scanned"; image: string; result: ScanResult }
  | {
      kind: "proposal";
      image: string;
      found: boolean;
      draft: Draft;
      saving: boolean;
      failed: boolean;
      match: Match | null;
    }
  | { kind: "saved"; image: string; item: Item }
  | { kind: "photoAdded"; image: string; item: Item }
  | { kind: "error"; image: string; mode: Mode };

const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export default function Station() {
  const camera = useCamera();
  const { data, refresh } = useWorkshop();
  const [mode, setMode] = useState<Mode>("scan");
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [flash, setFlash] = useState(0);

  const busy = phase.kind === "working" || (phase.kind === "proposal" && phase.saving);

  async function run(image: string, as: Mode) {
    setPhase({ kind: "working", image, mode: as });
    try {
      if (as === "scan") {
        const res = await fetch("/api/scan", postJson({ image }));
        if (!res.ok) throw new Error(`scan ${res.status}`);
        setPhase({ kind: "scanned", image, result: (await res.json()) as ScanResult });
        void refresh();
      } else {
        const res = await fetch("/api/identify", postJson({ image }));
        if (!res.ok) throw new Error(`identify ${res.status}`);
        const p = (await res.json()) as IdentifyResult;
        setPhase({
          kind: "proposal",
          image,
          found: p.found,
          saving: false,
          failed: false,
          match: p.match,
          draft: {
            name: p.found ? p.name : "",
            category: p.category || "Other",
            description: p.found ? p.description : "",
            details: p.found ? p.details : [],
          },
        });
      }
    } catch (e) {
      console.error(e);
      setPhase({ kind: "error", image, mode: as });
    }
  }

  function capture() {
    const video = camera.videoRef.current;
    if (!video || busy || camera.error) return;
    const image = grabJpeg(video);
    if (!image) return;
    setFlash((n) => n + 1);
    void run(image, mode);
  }

  const captureRef = useRef(capture);
  useEffect(() => {
    captureRef.current = capture;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      if (document.activeElement && document.activeElement !== document.body) return;
      e.preventDefault();
      captureRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function switchMode(next: Mode) {
    setMode(next);
    if (!busy) setPhase({ kind: "idle" });
  }

  function editDraft(patch: Partial<Draft>) {
    if (phase.kind === "proposal") setPhase({ ...phase, draft: { ...phase.draft, ...patch } });
  }

  async function save() {
    if (phase.kind !== "proposal" || !phase.draft.name.trim()) return;
    const current = phase;
    setPhase({ ...current, saving: true, failed: false });
    const res = await fetch("/api/items", postJson({ ...current.draft, image: current.image })).catch(() => null);
    if (!res?.ok) {
      setPhase({ ...current, saving: false, failed: true });
      return;
    }
    setPhase({ kind: "saved", image: current.image, item: (await res.json()) as Item });
    void refresh();
  }

  function registerFrom(image: string) {
    setMode("register");
    void run(image, "register");
  }

  async function scanInto(match: Match, image: string, observed: string) {
    setPhase({ kind: "working", image, mode: "scan", label: "Scanning in" });
    const res = await fetch(
      `/api/items/${match.item.id}/scan`,
      postJson({ image, confidence: match.confidence, observed }),
    ).catch(() => null);
    if (!res?.ok) {
      setPhase({ kind: "error", image, mode: "register" });
      return;
    }
    setPhase({ kind: "scanned", image, result: (await res.json()) as ScanResult });
    void refresh();
  }

  async function addPhotoTo(match: Match, image: string) {
    setPhase({ kind: "working", image, mode: "register", label: "Saving photo" });
    const res = await fetch(`/api/items/${match.item.id}`, patchJson({ addPhoto: image })).catch(() => null);
    if (!res?.ok) {
      setPhase({ kind: "error", image, mode: "register" });
      return;
    }
    setPhase({ kind: "photoAdded", image, item: (await res.json()) as Item });
    void refresh();
  }

  function registerAnyway() {
    if (phase.kind === "proposal") setPhase({ ...phase, match: null });
  }

  async function registerFromStored(name: string) {
    try {
      registerFrom(await storedImageAsDataUrl(name));
    } catch (e) {
      console.error("Couldn't load the stored photo:", e);
    }
  }

  // Logs links here with ?register=<photo> to register an unknown object from its capture.
  const handledRegisterParam = useRef(false);
  useEffect(() => {
    if (handledRegisterParam.current) return;
    handledRegisterParam.current = true;
    const name = new URLSearchParams(window.location.search).get("register");
    if (!name || !/^[\w-]+\.jpg$/.test(name)) return;
    window.history.replaceState(null, "", "/");
    void registerFromStored(name);
  });

  const items = data?.items ?? [];

  return (
    <div className="app">
      <TopBar data={data}>
        <label className="cam">
          <span className="sr-only">Camera</span>
          <CameraIcon size={18} />
          <select
            value={camera.deviceId}
            disabled={!camera.devices.length || busy}
            onChange={(e) => camera.choose(e.target.value)}
          >
            {camera.devices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Camera ${i + 1}`}
              </option>
            ))}
          </select>
          <ChevronIcon size={16} />
        </label>
      </TopBar>

      <main className="stage station">
        <section className="booth" aria-label="Camera">
          <div className="feed">
            <video ref={camera.videoRef} autoPlay muted playsInline aria-label="Live camera" />
            <span className="feed-mode">{mode === "scan" ? "Scan" : "Register"}</span>
            {flash > 0 && <span key={flash} className="flash" aria-hidden="true" />}
            {camera.error && (
              <div className="feed-msg">
                <p>{camera.error}</p>
                <button className="pill" onClick={() => void camera.retry()}>
                  <RetryIcon size={18} />
                  Retry
                </button>
              </div>
            )}
          </div>

          <div className="controls">
            <div className="modes" role="group" aria-label="Mode">
              <button aria-pressed={mode === "scan"} onClick={() => switchMode("scan")} disabled={busy}>
                <ScanIcon size={18} />
                Scan
              </button>
              <button aria-pressed={mode === "register"} onClick={() => switchMode("register")} disabled={busy}>
                <PlusIcon size={18} />
                Register
              </button>
            </div>
            <button className="primary" onClick={capture} disabled={busy || !!camera.error} aria-keyshortcuts="Space">
              {mode === "scan" ? <ScanIcon /> : <CameraIcon />}
              {mode === "scan" ? "Scan item" : "Capture"}
            </button>
            <span className="hint" aria-hidden="true">
              <kbd>Space</kbd>
            </span>
          </div>
        </section>

        <div className="side">
          <section className="card" aria-label="Result" aria-live="polite">
            <ResultCard
              phase={phase}
              mode={mode}
              items={items}
              onEdit={editDraft}
              onSave={() => void save()}
              onRetake={() => setPhase({ kind: "idle" })}
              onRetry={(p) => void run(p.image, p.mode)}
              onRegister={registerFrom}
              onScanInto={(m, image, observed) => void scanInto(m, image, observed)}
              onAddPhoto={(m, image) => void addPhotoTo(m, image)}
              onRegisterAnyway={registerAnyway}
            />
          </section>
        </div>
      </main>
    </div>
  );
}

function ResultCard({
  phase,
  mode,
  items,
  onEdit,
  onSave,
  onRetake,
  onRetry,
  onRegister,
  onScanInto,
  onAddPhoto,
  onRegisterAnyway,
}: {
  phase: Phase;
  mode: Mode;
  items: Item[];
  onEdit: (patch: Partial<Draft>) => void;
  onSave: () => void;
  onRetake: () => void;
  onRetry: (p: { image: string; mode: Mode }) => void;
  onRegister: (image: string) => void;
  onScanInto: (match: Match, image: string, observed: string) => void;
  onAddPhoto: (match: Match, image: string) => void;
  onRegisterAnyway: () => void;
}) {
  if (phase.kind === "idle") {
    return (
      <div className="empty">
        {mode === "scan" ? <ScanIcon size={28} /> : <CameraIcon size={28} />}
        <p>{mode === "scan" ? "Hold an item to the camera and scan." : "Hold a new item to the camera and capture."}</p>
      </div>
    );
  }

  const shot = <img className="shot" src={phase.image} alt="Captured item" />;

  if (phase.kind === "working") {
    return (
      <>
        {shot}
        <p className="title muted working">{phase.label ?? (phase.mode === "scan" ? "Checking" : "Identifying")}</p>
      </>
    );
  }

  if (phase.kind === "error") {
    return (
      <>
        {shot}
        <div className="err" role="alert">
          <p>Gemini didn&apos;t answer.</p>
          <button className="pill dark" onClick={() => onRetry(phase)}>
            <RetryIcon size={18} />
            Try again
          </button>
        </div>
      </>
    );
  }

  if (phase.kind === "saved") {
    return (
      <>
        {shot}
        <p className="title">{phase.item.name}</p>
        <p className="stamp-line ok">
          <CheckIcon size={16} />
          Added to catalog
        </p>
        <div className="actions">
          <Link className="pill dark" href={`/items/${phase.item.id}`}>
            Open item
          </Link>
          <button className="link-btn" onClick={onRetake}>
            <PlusIcon size={18} />
            Register another
          </button>
        </div>
      </>
    );
  }

  if (phase.kind === "photoAdded") {
    return (
      <>
        {shot}
        <p className="title">{phase.item.name}</p>
        <p className="stamp-line ok">
          <CheckIcon size={16} />
          Photo added · {phase.item.photos.length} photos
        </p>
        <div className="actions">
          <Link className="pill dark" href={`/items/${phase.item.id}`}>
            Open item
          </Link>
        </div>
      </>
    );
  }

  if (phase.kind === "proposal" && phase.match) {
    const { match } = phase;
    return (
      <>
        {shot}
        <div className="dupe">
          <p className="dupe-title">Already in catalog</p>
          <Link href={`/items/${match.item.id}`} className="dupe-item">
            <img src={imageUrl(match.item.photos[0])} alt="" />
            <span>
              <b>{match.item.name}</b>
              <small>
                Count {match.item.count} · checked{" "}
                {match.item.lastCheckedAt ? ago(match.item.lastCheckedAt) : "never"} ·{" "}
                {Math.round(match.confidence * 100)}% match
              </small>
            </span>
          </Link>
        </div>
        <div className="actions">
          <button className="pill dark" onClick={() => onScanInto(match, phase.image, phase.draft.name)}>
            <ScanIcon size={18} />
            Scan in +1
          </button>
          <button className="link-btn" onClick={() => onAddPhoto(match, phase.image)}>
            <PhotoIcon size={18} />
            Add photo to item
          </button>
        </div>
        <button className="link-btn quiet" onClick={onRegisterAnyway}>
          Different item? Register as new
        </button>
      </>
    );
  }

  if (phase.kind === "proposal") {
    const { draft } = phase;
    const clash = draft.name.trim() ? items.find((i) => normalise(i.name) === normalise(draft.name)) : undefined;
    return (
      <>
        {shot}
        {!phase.found && <p className="note">No clear object found. Enter the details or retake.</p>}
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
        >
          <label className="field">
            <span>Name</span>
            <input
              className="name-input"
              value={draft.name}
              onChange={(e) => onEdit({ name: e.target.value })}
              required
              maxLength={80}
              aria-describedby={clash ? "name-clash" : undefined}
            />
          </label>
          {clash && (
            <p className="field-note" id="name-clash">
              An item with this name is already in the catalog. <Link href={`/items/${clash.id}`}>Open it</Link>
            </p>
          )}
          <label className="field">
            <span>Category</span>
            <select value={draft.category} onChange={(e) => onEdit({ category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Description</span>
            <textarea
              rows={4}
              value={draft.description}
              onChange={(e) => onEdit({ description: e.target.value })}
              maxLength={240}
            />
          </label>
          <div className="field">
            <label htmlFor="new-details">Details</label>
            <DetailsEditor id="new-details" value={draft.details} onChange={(details) => onEdit({ details })} />
          </div>
          {phase.failed && <p className="err-line">Couldn&apos;t save. Try again.</p>}
          <div className="actions">
            <button className="pill dark" type="submit" disabled={phase.saving || !draft.name.trim()}>
              <PlusIcon size={18} />
              {phase.saving ? "Saving" : "Save to catalog"}
            </button>
            <button className="link-btn" type="button" onClick={onRetake} disabled={phase.saving}>
              <RetryIcon size={18} />
              Retake
            </button>
          </div>
        </form>
      </>
    );
  }

  const { result } = phase;

  if (result.status === "empty") {
    return (
      <>
        {shot}
        <p className="title muted">Nothing found</p>
        <p className="stamp-line">Hold the item closer to the camera.</p>
      </>
    );
  }

  if (result.status === "unknown") {
    return (
      <>
        {shot}
        <p className="title alert">
          <AlertIcon size={30} />
          Unknown object
        </p>
        <p className="observed">{result.alert.observed}</p>
        <p className="stamp-line">
          <PhoneIcon size={16} />
          Manager notified · {formatTime(result.alert.at)}
        </p>
        <div className="actions">
          <button className="pill dark" onClick={() => onRegister(phase.image)}>
            <PlusIcon size={18} />
            Register it
          </button>
          <Link className="link-btn" href="/phone">
            Open chat
          </Link>
        </div>
      </>
    );
  }

  const { item, previousCheckedAt } = result;
  return (
    <>
      {shot}
      <p className="title">{item.name}</p>
      <dl className="facts-row">
        <div>
          <dt>Count</dt>
          <dd className="count-up">{item.count}</dd>
        </div>
        <div>
          <dt>Last checked</dt>
          <dd>
            Now
            <small>
              {previousCheckedAt ? `was ${formatDate(previousCheckedAt)} · ${ago(previousCheckedAt)}` : "first check"}
            </small>
          </dd>
        </div>
      </dl>
      <div className="actions">
        <Link className="pill dark" href={`/items/${item.id}`}>
          Open item
        </Link>
      </div>
    </>
  );
}
