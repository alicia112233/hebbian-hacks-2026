import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { LogEvent, State } from "./types";

const DATA = process.env.SORTER_DATA_DIR || path.join(process.cwd(), "data");
const IMAGES = path.join(DATA, "images");
const DB = path.join(DATA, "db.json");
const MAX_SCANS = 500;
const MAX_EVENTS = 3000;

let queue: Promise<unknown> = Promise.resolve();

/** Data saved before the event log existed gets events rebuilt from its items and scans. */
function withEvents(state: State): State {
  if (Array.isArray(state.events)) return state;
  const names = new Map(state.items.map((i) => [i.id, i.name]));
  const note = "From earlier records";
  const events: LogEvent[] = [
    ...state.items.map(
      (i): LogEvent => ({
        id: `reg-${i.id}`,
        at: i.createdAt,
        type: "register",
        itemId: i.id,
        itemName: i.name,
        image: i.photos[0] ?? null,
        lines: [`Category: ${i.category}`, ...(i.details.length ? [`Details: ${i.details.join(", ")}`] : [])],
        note,
      }),
    ),
    ...state.scans.map(
      (s): LogEvent => ({
        id: `scan-${s.id}`,
        at: s.at,
        type: s.itemId ? "scan" : "unknown",
        itemId: s.itemId,
        itemName: s.itemId ? (names.get(s.itemId) ?? s.observed) : null,
        image: s.image,
        confidence: s.confidence,
        observed: s.observed,
        note,
      }),
    ),
  ];
  events.sort((a, b) => a.at - b.at);
  return { ...state, events };
}

async function read(): Promise<State> {
  let raw: string;
  try {
    raw = await readFile(DB, "utf8");
  } catch {
    return { items: [], scans: [], alerts: [], events: [] };
  }
  // Strip a byte-order mark (some Windows editors add one). A corrupt file throws
  // instead of returning empty, so a bad edit can never silently wipe the catalog.
  return withEvents(JSON.parse(raw.replace(/^﻿/, "")) as State);
}

export function readState(): Promise<State> {
  return read();
}

/** Serialises read-modify-write so concurrent requests can't overwrite each other. */
export function update<T>(fn: (state: State) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const state = await read();
    const result = await fn(state);
    state.scans = state.scans.slice(-MAX_SCANS);
    state.events = state.events.slice(-MAX_EVENTS);
    await mkdir(DATA, { recursive: true });
    await writeFile(DB, JSON.stringify(state, null, 2));
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Appends an event to the log inside an update(). */
export function logEvent(state: State, event: Omit<LogEvent, "id" | "at"> & { at?: number }): LogEvent {
  const entry: LogEvent = { ...event, id: crypto.randomUUID(), at: event.at ?? Date.now() };
  state.events.push(entry);
  return entry;
}

export async function saveImage(base64Jpeg: string): Promise<string> {
  await mkdir(IMAGES, { recursive: true });
  const name = `${crypto.randomUUID()}.jpg`;
  await writeFile(path.join(IMAGES, name), Buffer.from(base64Jpeg, "base64"));
  return name;
}

export async function loadImage(name: string): Promise<Buffer | null> {
  if (!/^[\w-]+\.jpg$/.test(name)) return null;
  try {
    return await readFile(path.join(IMAGES, name));
  } catch {
    return null;
  }
}

/** Accepts a data URL or bare base64 and returns bare base64, or null if it isn't a JPEG. */
export function parseJpeg(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const bare = input.replace(/^data:image\/jpeg;base64,/, "");
  return /^[A-Za-z0-9+/=]+$/.test(bare) && bare.length > 100 ? bare : null;
}
