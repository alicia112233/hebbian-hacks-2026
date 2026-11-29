import { logEvent, parseJpeg, readState, saveImage, update } from "../../../lib/db";
import { askJson, jpeg, type Part } from "../../../lib/gemini";
import { catalogParts, SAME_ITEM_RULE } from "../../../lib/match";
import { STATION, type ScanResult } from "../../../lib/types";

const MIN_CONFIDENCE = 0.55;

const PROMPT =
  "You check items at a workshop scanning station. Above is the catalog: each entry has an id, a name and a reference photo. " +
  "The last photo is the scan. Decide whether the main object in the scan is the same item as one catalog entry. " +
  `${SAME_ITEM_RULE} ` +
  "status: 'match' with item_id set to that entry's id; 'unknown' for an object that is not in the catalog; " +
  "'empty' when there is no clear object (only background, hands or a person). " +
  "observed: short label for the object you see. confidence: 0 to 1 for your status decision. " +
  "closest_name: the most similar catalog name, or empty.";

const SCHEMA = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["match", "unknown", "empty"] },
    item_id: { type: "string" },
    confidence: { type: "number" },
    observed: { type: "string" },
    closest_name: { type: "string" },
  },
  required: ["status", "item_id", "confidence", "observed", "closest_name"],
};

type Verdict = {
  status: "match" | "unknown" | "empty";
  item_id: string;
  confidence: number;
  observed: string;
  closest_name: string;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { image?: unknown } | null;
  const image = parseJpeg(body?.image);
  if (!image) return Response.json({ error: "No image received." }, { status: 400 });

  const { items } = await readState();
  const parts: Part[] = await catalogParts(items);
  if (!items.length) parts.push({ text: "The catalog is empty." });
  parts.push({ text: "Scan photo:" }, jpeg(image), { text: PROMPT });

  let verdict: Verdict;
  try {
    verdict = await askJson<Verdict>(parts, SCHEMA);
  } catch (e) {
    console.error("Scan failed:", e);
    return Response.json({ error: "Gemini didn't answer." }, { status: 502 });
  }

  if (verdict.status === "empty") {
    return Response.json({ status: "empty", observed: verdict.observed } satisfies ScanResult);
  }

  const matched =
    verdict.status === "match" && verdict.confidence >= MIN_CONFIDENCE
      ? items.find((i) => i.id === verdict.item_id)
      : undefined;
  const file = await saveImage(image);
  const now = Date.now();

  const result = await update<ScanResult>((state) => {
    const scan = {
      id: crypto.randomUUID(),
      at: now,
      itemId: null as string | null,
      image: file,
      confidence: verdict.confidence,
      observed: verdict.observed,
    };
    const item = matched && state.items.find((i) => i.id === matched.id);
    if (item) {
      const previousCheckedAt = item.lastCheckedAt;
      item.count += 1;
      item.lastCheckedAt = now;
      scan.itemId = item.id;
      state.scans.push(scan);
      logEvent(state, {
        at: now,
        type: "scan",
        itemId: item.id,
        itemName: item.name,
        image: file,
        reference: item.photos[0],
        confidence: verdict.confidence,
        observed: verdict.observed,
        count: { from: item.count - 1, to: item.count },
        checked: { from: previousCheckedAt, to: now },
      });
      return { status: "match", item, scan, previousCheckedAt };
    }
    const closest = verdict.closest_name ? `Closest catalog item: ${verdict.closest_name}.` : "Catalog has no similar item.";
    logEvent(state, {
      at: now,
      type: "unknown",
      itemId: null,
      itemName: null,
      image: file,
      confidence: verdict.confidence,
      observed: verdict.observed || "Unidentified object",
      lines: [closest],
      note: `Manager notified (${STATION})`,
    });
    const alert = {
      id: crypto.randomUUID(),
      at: now,
      scanId: scan.id,
      image: file,
      observed: verdict.observed || "Unidentified object",
      details: `${closest} Confidence ${Math.round(verdict.confidence * 100)}%.`,
      station: STATION,
    };
    state.scans.push(scan);
    state.alerts.push(alert);
    return { status: "unknown", scan, alert };
  });

  return Response.json(result);
}
