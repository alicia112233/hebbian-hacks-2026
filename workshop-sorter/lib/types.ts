export type Item = {
  id: string;
  name: string;
  category: string;
  description: string;
  details: string[];
  /** Reference photo file names, served from /api/images/<name>. */
  photos: string[];
  count: number;
  createdAt: number;
  lastCheckedAt: number | null;
};

export type Scan = {
  id: string;
  at: number;
  itemId: string | null;
  image: string;
  confidence: number;
  observed: string;
};

export type Alert = {
  id: string;
  at: number;
  scanId: string;
  image: string;
  observed: string;
  details: string;
  station: string;
};

export type LogType = "register" | "scan" | "unknown" | "photo" | "count" | "edit" | "delete" | "clear";

export type LogEvent = {
  id: string;
  at: number;
  type: LogType;
  itemId: string | null;
  /** Item name at the time of the event (kept after the item is renamed or deleted). */
  itemName: string | null;
  /** The photo behind the event: the capture, the added photo, or the item's photo. */
  image: string | null;
  /** For scans: the item's reference photo the capture was matched against, frozen at scan time. */
  reference?: string;
  confidence?: number;
  /** What Gemini saw in the capture. */
  observed?: string;
  count?: { from: number; to: number };
  checked?: { from: number | null; to: number };
  /** Human-readable detail lines, e.g. "Name: A → B" or "Category: Hand tools". */
  lines?: string[];
  note?: string;
};

export type State = { items: Item[]; scans: Scan[]; alerts: Alert[]; events: LogEvent[] };

/** What /api/state sends: everything except the event log. */
export type Snapshot = Pick<State, "items" | "scans" | "alerts">

export type Proposal = {
  found: boolean;
  name: string;
  category: string;
  description: string;
  details: string[];
};

export type IdentifyResult = Proposal & { match: { item: Item; confidence: number } | null };

export type ScanResult =
  | { status: "match"; item: Item; scan: Scan; previousCheckedAt: number | null }
  | { status: "unknown"; scan: Scan; alert: Alert }
  | { status: "empty"; observed: string };

export const CATEGORIES = [
  "Hand tools",
  "Power tools",
  "Fasteners",
  "Electrical",
  "Measuring",
  "Consumables",
  "Safety",
  "Other",
] as const;

export const STATION = "Station 1";
export const STALE_DAYS = 7;
