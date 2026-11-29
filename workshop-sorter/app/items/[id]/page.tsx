"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ago, fileToJpeg, formatDate, formatTime, imageUrl, isDue, patchJson, useWorkshop } from "../../../lib/client";
import { CATEGORIES, STALE_DAYS, type Item, type Scan } from "../../../lib/types";
import DetailsEditor from "../../details-editor";
import { BackIcon, ClockIcon, EditIcon, MinusIcon, PhotoIcon, PlusIcon, TrashIcon } from "../../icons";
import TopBar from "../../top-bar";

type Data = { item: Item; scans: Scan[] };
type Draft = { name: string; category: string; description: string; details: string[] };

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const workshop = useWorkshop();
  const [data, setData] = useState<Data | null>(null);
  const [missing, setMissing] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/items/${id}`, { cache: "no-store" });
    if (res.status === 404) setMissing(true);
    else if (res.ok) setData((await res.json()) as Data);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!confirmDelete) return;
    const t = window.setTimeout(() => setConfirmDelete(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirmDelete]);

  async function patch(body: object) {
    setBusy(true);
    const res = await fetch(`/api/items/${id}`, patchJson(body)).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      const item = (await res.json()) as Item;
      setData((d) => (d ? { ...d, item } : d));
      return true;
    }
    return false;
  }

  async function addPhoto(file: File) {
    const image = await fileToJpeg(file);
    await patch({ addPhoto: image });
  }

  async function saveEdit() {
    if (!draft || !draft.name.trim()) return;
    if (await patch(draft)) setDraft(null);
  }

  async function remove() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/items/${id}`, { method: "DELETE" }).catch(() => null);
    setBusy(false);
    if (res?.ok) router.push("/catalog");
  }

  if (missing) {
    return (
      <div className="app">
        <TopBar data={workshop.data} />
        <main className="page-msg">
          <p>Item not found.</p>
          <Link className="pill dark" href="/catalog">
            <BackIcon size={18} />
            Back to catalog
          </Link>
        </main>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="app">
        <TopBar data={workshop.data} />
      </div>
    );
  }

  const { item, scans } = data;
  const images = [
    ...item.photos.map((file) => ({ file, label: "Reference photo" })),
    ...scans.slice(0, 12).map((s) => ({ file: s.image, label: `Scan ${formatDate(s.at)} ${formatTime(s.at)}` })),
  ];
  const main = images.find((i) => i.file === selected) ?? images[0];
  const due = isDue(item.lastCheckedAt);

  return (
    <div className="app">
      <TopBar data={workshop.data} />

      <main className="stage">
        <section className="booth gallery" aria-label="Photos">
          <figure className="gallery-main">
            <img src={imageUrl(main.file)} alt={main.label} />
            <figcaption>{main.label}</figcaption>
          </figure>
          <ul className="thumbs">
            {images.map((img) => (
              <li key={img.file}>
                <button
                  type="button"
                  aria-label={img.label}
                  aria-current={img.file === main.file ? "true" : undefined}
                  onClick={() => setSelected(img.file)}
                >
                  <img src={imageUrl(img.file)} alt="" />
                </button>
              </li>
            ))}
          </ul>
          <div className="controls">
            <Link className="pill" href="/catalog">
              <BackIcon size={18} />
              Catalog
            </Link>
            <button className="pill" onClick={() => fileRef.current?.click()} disabled={busy}>
              <PhotoIcon size={18} />
              Add photo
            </button>
            <input
              ref={fileRef}
              className="sr-only"
              type="file"
              accept="image/*"
              capture="environment"
              tabIndex={-1}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void addPhoto(file);
                e.target.value = "";
              }}
            />
          </div>
        </section>

        <section className="card">
          {draft ? (
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                void saveEdit();
              }}
            >
              <label className="field">
                <span>Name</span>
                <input
                  className="name-input"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  required
                  maxLength={80}
                />
              </label>
              <label className="field">
                <span>Category</span>
                <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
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
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  maxLength={240}
                />
              </label>
              <div className="field">
                <label htmlFor="edit-details">Details</label>
                <DetailsEditor
                  id="edit-details"
                  value={draft.details}
                  onChange={(details) => setDraft({ ...draft, details })}
                />
              </div>
              <div className="actions">
                <button className="pill dark" type="submit" disabled={busy || !draft.name.trim()}>
                  Save
                </button>
                <button className="link-btn" type="button" onClick={() => setDraft(null)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <p className="kind">{item.category}</p>
              <h1 className="title">{item.name}</h1>
              {item.description && <p className="desc">{item.description}</p>}
              {item.details.length > 0 && (
                <ul className="chips">
                  {item.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              )}

              <dl className="facts">
                <div className="fact-count">
                  <dt>Count</dt>
                  <dd>
                    <button
                      className="step"
                      aria-label="Decrease count"
                      onClick={() => void patch({ countDelta: -1 })}
                      disabled={busy || item.count === 0}
                    >
                      <MinusIcon size={18} />
                    </button>
                    <span className="big-count">{item.count}</span>
                    <button
                      className="step"
                      aria-label="Increase count"
                      onClick={() => void patch({ countDelta: 1 })}
                      disabled={busy}
                    >
                      <PlusIcon size={18} />
                    </button>
                  </dd>
                </div>
                <div className="fact-checked" data-due={due || undefined}>
                  <dt>Last checked</dt>
                  <dd>
                    {due && <ClockIcon size={18} />}
                    {item.lastCheckedAt ? formatDate(item.lastCheckedAt) : "Never"}
                    <small>
                      {item.lastCheckedAt ? ago(item.lastCheckedAt) : "not scanned"}
                      {due ? ` · due (over ${STALE_DAYS} days)` : ""}
                    </small>
                  </dd>
                </div>
                <div>
                  <dt>Registered</dt>
                  <dd className="plain">{formatDate(item.createdAt)}</dd>
                </div>
              </dl>

              <div className="actions">
                <button
                  className="pill dark"
                  onClick={() =>
                    setDraft({
                      name: item.name,
                      category: item.category,
                      description: item.description,
                      details: item.details,
                    })
                  }
                >
                  <EditIcon size={18} />
                  Edit
                </button>
                <button className={confirmDelete ? "link-btn danger" : "link-btn"} onClick={() => void remove()} disabled={busy}>
                  <TrashIcon size={18} />
                  {confirmDelete ? "Delete item" : "Delete"}
                </button>
              </div>
            </>
          )}
        </section>
      </main>

      <section className="catalog" aria-labelledby="log-title">
        <div className="catalog-head">
          <h2 id="log-title">Scan log</h2>
          <span className="stamp-muted">{scans.length} scans</span>
        </div>
        {scans.length === 0 ? (
          <p className="empty-line">Not scanned yet.</p>
        ) : (
          <ol className="log">
            {scans.map((s) => (
              <li key={s.id}>
                <img src={imageUrl(s.image)} alt="" />
                <span className="log-when">
                  {formatDate(s.at)} · {formatTime(s.at)}
                </span>
                <span className="log-seen">{s.observed}</span>
                <span className="log-conf">{Math.round(s.confidence * 100)}%</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
