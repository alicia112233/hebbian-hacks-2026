import type { NextRequest } from "next/server";
import { logEvent, parseJpeg, saveImage, update } from "../../../../../lib/db";
import type { Scan, ScanResult } from "../../../../../lib/types";

type Body = { image?: unknown; confidence?: unknown; observed?: unknown };

/** Scan a known item in directly (e.g. after registration spotted it is already in the catalog). */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/items/[id]/scan">) {
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as Body | null;
  const image = parseJpeg(body?.image);
  if (!image) return Response.json({ error: "No image received." }, { status: 400 });
  const confidence = typeof body?.confidence === "number" ? Math.min(1, Math.max(0, body.confidence)) : 1;
  const seen = typeof body?.observed === "string" ? body.observed.trim().slice(0, 80) : "";

  const file = await saveImage(image);
  const now = Date.now();
  const result = await update<ScanResult | null>((state) => {
    const item = state.items.find((i) => i.id === id);
    if (!item) return null;
    const previousCheckedAt = item.lastCheckedAt;
    item.count += 1;
    item.lastCheckedAt = now;
    const scan: Scan = {
      id: crypto.randomUUID(),
      at: now,
      itemId: item.id,
      image: file,
      confidence,
      observed: seen || item.name,
    };
    state.scans.push(scan);
    logEvent(state, {
      at: now,
      type: "scan",
      itemId: item.id,
      itemName: item.name,
      image: file,
      reference: item.photos[0],
      confidence,
      // Only what Gemini actually reported; never the catalog name.
      ...(seen ? { observed: seen } : {}),
      count: { from: item.count - 1, to: item.count },
      checked: { from: previousCheckedAt, to: now },
      note: "Scanned in from the duplicate check while registering",
    });
    return { status: "match", item, scan, previousCheckedAt };
  });

  if (!result) return Response.json({ error: "Item not found." }, { status: 404 });
  return Response.json(result);
}
