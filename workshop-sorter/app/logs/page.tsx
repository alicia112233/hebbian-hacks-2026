"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { imageUrl, useWorkshop } from "../../lib/client";
import type { Item, LogEvent, LogType } from "../../lib/types";
import {
  AlertIcon,
  ChevronIcon,
  EditIcon,
  MinusIcon,
  PhoneIcon,
  PhotoIcon,
  PlusIcon,
  RetryIcon,
  ScanIcon,
  SearchIcon,
  TrashIcon,
} from "../icons";
import TopBar from "../top-bar";

type Filter = "all" | "register" | "scan" | "unknown" | "changes";
type Range = "all" | "week" | "today";

const PAGE = 100;
const DAY = 86_400_000;
const CHANGES: LogType[] = ["photo", "count", "edit", "delete", "clear"];

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "register", label: "Registered" },
  { key: "scan", label: "Scanned" },
  { key: "unknown", label: "Unknown" },
  { key: "changes", label: "Changes" },
];

const RANGES: { key: Range; label: string }[] = [
  { key: "all", label: "All time" },
  { key: "week", label: "7 days" },
  { key: "today", label: "Today" },
];

const LABELS: Record<LogType, string> = {
  register: "Registered",
  scan: "Scanned +1",
  unknown: "Unknown",
  photo: "Photo added",
  count: "Count changed",
  edit: "Edited",
  delete: "Deleted",
  clear: "Alerts cleared",
};

const pct = (n: number) => `${Math.round(n * 100)}%`;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

const timeOfDay = (ms: number) =>
  new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

const fullStamp = (ms: number) =>
  new Date(ms).toLocaleString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

function dayLabel(ms: number, today: number) {
  const date = new Date(ms).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  if (ms >= today) return `Today · ${date}`;
  if (ms >= today - DAY) return `Yesterday · ${date}`;
  return date;
}

function matchesFilter(e: LogEvent, f: Filter) {
  if (f === "all") return true;
  if (f === "changes") return CHANGES.includes(e.type);
  return e.type === f;
}

const Stamp = ({ children }: { children: React.ReactNode }) => <span className="stamp-num">{children}</span>;

/** One-line summary for the row; numbers set in the stamp face. */
function Summary({ e }: { e: LogEvent }) {
  const count = e.count && (
    <>
      Count <Stamp>{e.count.from}</Stamp> → <Stamp>{e.count.to}</Stamp>
    </>
  );
  switch (e.type) {
    case "scan":
      return (
        <>
          {count}
          {count && e.confidence !== undefined && " · "}
          {e.confidence !== undefined && (
            <>
              <Stamp>{pct(e.confidence)}</Stamp> match
            </>
          )}
        </>
      );
    case "count":
      return <>{count}</>;
    case "unknown":
      return <>{[e.lines?.[0], e.note].filter(Boolean).join(" · ")}</>;
    case "clear":
      return <>{e.note}</>;
    default:
      return <>{(e.lines ?? []).join(" · ")}</>;
  }
}

function TypeBadge({ e }: { e: LogEvent }) {
  const down = e.type === "count" && e.count && e.count.to < e.count.from;
  const icon = {
    register: <PlusIcon size={14} />,
    scan: <ScanIcon size={14} />,
    unknown: <AlertIcon size={14} />,
    photo: <PhotoIcon size={14} />,
    count: down ? <MinusIcon size={14} /> : <PlusIcon size={14} />,
    edit: <EditIcon size={14} />,
    delete: <TrashIcon size={14} />,
    clear: <PhoneIcon size={14} />,
  }[e.type];
  return (
    <span className="log-type" data-type={e.type}>
      {icon}
      {LABELS[e.type]}
    </span>
  );
}

export default function LogsPage() {
  const workshop = useWorkshop();
  const [events, setEvents] = useState<LogEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [range, setRange] = useState<Range>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/logs", { cache: "no-store" }).catch(() => null);
    if (!res?.ok) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setEvents(((await res.json()) as { events: LogEvent[] }).events);
  }, []);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(t);
  }, [load]);

  const items = useMemo(() => new Map((workshop.data?.items ?? []).map((i) => [i.id, i])), [workshop.data]);
  const today = startOfToday();
  const all = useMemo(() => events ?? [], [events]);

  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const since = range === "today" ? today : range === "week" ? Date.now() - 7 * DAY : 0;
    return all.filter(
      (e) =>
        e.at >= since &&
        (!q ||
          [e.itemName, e.observed, e.note, ...(e.lines ?? []), LABELS[e.type]]
            .filter(Boolean)
            .some((s) => String(s).toLowerCase().includes(q))),
    );
  }, [all, query, range, today]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: scoped.length, register: 0, scan: 0, unknown: 0, changes: 0 };
    for (const e of scoped) {
      if (e.type === "register" || e.type === "scan" || e.type === "unknown") c[e.type] += 1;
      else c.changes += 1;
    }
    return c;
  }, [scoped]);

  const shown = scoped.filter((e) => matchesFilter(e, filter));
  const visible = shown.slice(0, limit);
  const todayCount = all.filter((e) => e.at >= today).length;
  const filtered = filter !== "all" || range !== "all" || query.trim() !== "";

  return (
    <div className="app">
      <TopBar data={workshop.data} />

      <main className="catalog-page logs-page">
        <div className="catalog-top">
          <h1>Logs</h1>
          {events && (
            <p className="stamp-muted">
              {all.length} events · {todayCount} today
            </p>
          )}
        </div>

        <div className="toolbar">
          <label className="search">
            <SearchIcon size={18} />
            <span className="sr-only">Search</span>
            <input
              type="search"
              placeholder="Search item, what Gemini saw, details"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE);
              }}
            />
          </label>
          <div className="seg seg-types" role="group" aria-label="Event type">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                aria-pressed={filter === f.key}
                onClick={() => {
                  setFilter(f.key);
                  setLimit(PAGE);
                }}
              >
                {f.label}
                <span className="seg-count">{counts[f.key]}</span>
              </button>
            ))}
          </div>
          <div className="seg seg-range" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r.key}
                aria-pressed={range === r.key}
                onClick={() => {
                  setRange(r.key);
                  setLimit(PAGE);
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {failed && !events ? (
          <div className="empty-block">
            <p>Couldn&apos;t load the log.</p>
            <button className="pill dark" onClick={() => void load()}>
              <RetryIcon size={18} />
              Retry
            </button>
          </div>
        ) : !events ? (
          <p className="empty-block" role="status">
            Loading log…
          </p>
        ) : all.length === 0 ? (
          <div className="empty-block">
            <p>No events yet. Register or scan an item at the station.</p>
            <Link className="pill dark" href="/">
              <ScanIcon size={18} />
              Open station
            </Link>
          </div>
        ) : shown.length === 0 ? (
          <div className="empty-block">
            <p>No events match.</p>
            {filtered && (
              <button
                className="link-btn"
                onClick={() => {
                  setFilter("all");
                  setRange("all");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table logs-table">
                <thead>
                  <tr>
                    <th scope="col" className="col-time">
                      Time
                    </th>
                    <th scope="col" className="col-type">
                      Event
                    </th>
                    <th scope="col" className="col-photo">
                      <span className="sr-only">Photo</span>
                    </th>
                    <th scope="col" className="col-item">
                      Item
                    </th>
                    <th scope="col" className="col-details">
                      Details
                    </th>
                    <th scope="col" className="col-open">
                      <span className="sr-only">Expand</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((e, i) => {
                    const newDay = i === 0 || new Date(visible[i - 1].at).toDateString() !== new Date(e.at).toDateString();
                    const open = openId === e.id;
                    const item = e.itemId ? items.get(e.itemId) : undefined;
                    return (
                      <Fragment key={e.id}>
                        {newDay && (
                          <tr className="day-row">
                            <th colSpan={6} scope="colgroup">
                              {dayLabel(e.at, today)}
                            </th>
                          </tr>
                        )}
                        <tr className="event-row" data-open={open || undefined} onClick={() => setOpenId(open ? null : e.id)}>
                          <td className="col-time">
                            <time dateTime={new Date(e.at).toISOString()}>{timeOfDay(e.at)}</time>
                          </td>
                          <td className="col-type">
                            <TypeBadge e={e} />
                          </td>
                          <td className="col-photo">
                            {e.image ? (
                              <img src={imageUrl(e.image)} alt="" />
                            ) : (
                              <span className="no-photo" aria-hidden="true">
                                {e.type === "clear" ? <PhoneIcon size={20} /> : <PhotoIcon size={20} />}
                              </span>
                            )}
                          </td>
                          <td className="col-item">
                            <ItemCell e={e} item={item} />
                          </td>
                          <td className="col-details">{!open && <Summary e={e} />}</td>
                          <td className="col-open">
                            <button
                              className="expand"
                              aria-expanded={open}
                              aria-controls={open ? `log-${e.id}` : undefined}
                              aria-label={open ? "Hide details" : "Show details"}
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setOpenId(open ? null : e.id);
                              }}
                            >
                              <ChevronIcon size={18} />
                            </button>
                          </td>
                        </tr>
                        {open && (
                          <tr className="detail-row" id={`log-${e.id}`}>
                            <td colSpan={6}>
                              <Detail e={e} item={item} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {shown.length > visible.length && (
              <div className="more">
                <button className="pill" onClick={() => setLimit((n) => n + PAGE)}>
                  Show {Math.min(PAGE, shown.length - visible.length)} more
                </button>
                <span className="stamp-muted">
                  {visible.length} of {shown.length}
                </span>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function ItemCell({ e, item }: { e: LogEvent; item: Item | undefined }) {
  if (e.type === "unknown") {
    return (
      <>
        <span className="item-name alert">Unknown object</span>
        {e.observed && <span className="item-sub">{e.observed}</span>}
      </>
    );
  }
  if (e.type === "clear") return <span className="item-name">Manager chat</span>;
  const name = e.itemName ?? "Item";
  return (
    <>
      {item ? (
        <Link href={`/items/${item.id}`} className="item-name" onClick={(ev) => ev.stopPropagation()}>
          {name}
        </Link>
      ) : (
        <span className="item-name">{name}</span>
      )}
      {item && item.name !== name && <span className="item-sub">Now {item.name}</span>}
      {!item && e.type !== "delete" && <span className="item-sub">No longer in catalog</span>}
    </>
  );
}

function Detail({ e, item }: { e: LogEvent; item: Item | undefined }) {
  const captureLabel =
    e.type === "scan" || e.type === "unknown" ? "Capture" : e.type === "photo" ? "Added photo" : "Item photo";
  // Scans freeze the reference they were matched against; older migrated scans fall back to the item's current photo.
  const reference = e.type === "scan" ? (e.reference ?? item?.photos[0] ?? null) : null;
  const showReference = reference && reference !== e.image;
  const verdict =
    e.confidence !== undefined && (e.type === "scan" || e.type === "unknown") ? (
      <p className="log-verdict" data-type={e.type}>
        <span className="stamp-num">{pct(e.confidence)}</span>
        {e.type === "scan" ? "match" : "sure it's not in the catalog"}
      </p>
    ) : null;

  return (
    <div className="log-detail">
      {(e.image || showReference) && (
        <div className="log-compare">
          <div className="log-photos">
            {e.image && (
              <figure>
                <img src={imageUrl(e.image)} alt={`${captureLabel} for ${e.itemName ?? e.observed ?? "event"}`} />
                <figcaption>{captureLabel}</figcaption>
              </figure>
            )}
            {showReference && (
              <figure>
                <img src={imageUrl(reference)} alt={`Reference photo of ${e.itemName ?? "the item"}`} />
                <figcaption>Reference</figcaption>
              </figure>
            )}
          </div>
          {verdict}
        </div>
      )}
      <div className="log-side">
        {!(e.image || showReference) && verdict}
        <dl className="log-facts">
          <div>
            <dt>Time</dt>
            <dd className="stamp-num">{fullStamp(e.at)}</dd>
          </div>
          {e.observed && (
            <div>
              <dt>Gemini saw</dt>
              <dd>{e.observed}</dd>
            </div>
          )}
          {e.count && (
            <div>
              <dt>Count</dt>
              <dd>
                <span className="stamp-num">{e.count.from}</span> → <span className="stamp-num">{e.count.to}</span>
              </dd>
            </div>
          )}
          {e.checked && (
            <div>
              <dt>Last checked</dt>
              <dd>
                <span className="stamp-num">{e.checked.from ? fullStamp(e.checked.from) : "Never"}</span> →{" "}
                <span className="stamp-num">{fullStamp(e.checked.to)}</span>
              </dd>
            </div>
          )}
          {e.lines && e.lines.length > 0 && (
            <div>
              <dt>Details</dt>
              <dd>
                <ul>
                  {e.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          {e.note && (
            <div>
              <dt>Note</dt>
              <dd>{e.note}</dd>
            </div>
          )}
        </dl>
        <div className="actions">
          {item && (
            <Link className="pill dark" href={`/items/${item.id}`}>
              Open item
            </Link>
          )}
          {e.type === "unknown" && e.image && (
            <Link className="pill dark" href={`/?register=${encodeURIComponent(e.image)}`}>
              <PlusIcon size={18} />
              Register at station
            </Link>
          )}
          {e.type === "unknown" && (
            <Link className="link-btn" href="/phone">
              <PhoneIcon size={18} />
              Open chat
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
