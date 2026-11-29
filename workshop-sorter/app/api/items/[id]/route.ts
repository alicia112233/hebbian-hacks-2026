import type { NextRequest } from "next/server";
import { logEvent, parseJpeg, readState, saveImage, update } from "../../../../lib/db";
import { CATEGORIES } from "../../../../lib/types";

type Patch = {
  name?: unknown;
  category?: unknown;
  description?: unknown;
  details?: unknown;
  countDelta?: unknown;
  addPhoto?: unknown;
};

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/items/[id]">) {
  const { id } = await ctx.params;
  const { items, scans } = await readState();
  const item = items.find((i) => i.id === id);
  if (!item) return Response.json({ error: "Item not found." }, { status: 404 });
  return Response.json({ item, scans: scans.filter((s) => s.itemId === id).reverse() });
}

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/items/[id]">) {
  const { id } = await ctx.params;
  const body = ((await request.json().catch(() => null)) ?? {}) as Patch;
  const photo = parseJpeg(body.addPhoto);
  const photoFile = photo ? await saveImage(photo) : null;

  const item = await update((state) => {
    const found = state.items.find((i) => i.id === id);
    if (!found) return null;
    const changes: string[] = [];
    const before = found.name;

    const name = text(body.name, 80);
    if (name && name !== found.name) {
      changes.push(`Name: ${found.name} → ${name}`);
      found.name = name;
    }
    const category = text(body.category, 40);
    if (category && category !== found.category && (CATEGORIES as readonly string[]).includes(category)) {
      changes.push(`Category: ${found.category} → ${category}`);
      found.category = category;
    }
    const description = text(body.description, 240);
    if (description !== undefined && description !== found.description) {
      changes.push("Description updated");
      found.description = description;
    }
    if (Array.isArray(body.details)) {
      const details = body.details.map((d) => text(d, 40) ?? "").filter(Boolean).slice(0, 6);
      if (details.join("|") !== found.details.join("|")) {
        changes.push(`Details: ${found.details.join(", ") || "none"} → ${details.join(", ") || "none"}`);
        found.details = details;
      }
    }
    if (changes.length) {
      logEvent(state, { type: "edit", itemId: found.id, itemName: before, image: found.photos[0] ?? null, lines: changes });
    }

    if (typeof body.countDelta === "number" && Number.isFinite(body.countDelta)) {
      const from = found.count;
      found.count = Math.max(0, found.count + Math.trunc(body.countDelta));
      if (found.count !== from) {
        logEvent(state, {
          type: "count",
          itemId: found.id,
          itemName: found.name,
          image: found.photos[0] ?? null,
          count: { from, to: found.count },
          note: "Adjusted by hand",
        });
      }
    }
    if (photoFile) {
      found.photos.push(photoFile);
      logEvent(state, {
        type: "photo",
        itemId: found.id,
        itemName: found.name,
        image: photoFile,
        lines: [`${found.photos.length} reference photos`],
      });
    }
    return found;
  });

  if (!item) return Response.json({ error: "Item not found." }, { status: 404 });
  return Response.json(item);
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/items/[id]">) {
  const { id } = await ctx.params;
  const removed = await update((state) => {
    const item = state.items.find((i) => i.id === id);
    if (!item) return false;
    state.items = state.items.filter((i) => i.id !== id);
    logEvent(state, {
      type: "delete",
      itemId: item.id,
      itemName: item.name,
      image: item.photos[0] ?? null,
      lines: [`Count was ${item.count}`, `Category: ${item.category}`],
    });
    return true;
  });
  if (!removed) return Response.json({ error: "Item not found." }, { status: 404 });
  return new Response(null, { status: 204 });
}
