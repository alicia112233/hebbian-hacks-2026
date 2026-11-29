import { logEvent, parseJpeg, saveImage, update } from "../../../lib/db";
import { CATEGORIES, type Item } from "../../../lib/types";

type NewItem = { name?: unknown; category?: unknown; description?: unknown; details?: unknown; image?: unknown };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as NewItem | null;
  const image = parseJpeg(body?.image);
  const name = text(body?.name, 80);
  if (!image || !name) return Response.json({ error: "Name and photo are required." }, { status: 400 });

  const category = (CATEGORIES as readonly string[]).includes(text(body?.category, 40))
    ? text(body?.category, 40)
    : "Other";
  const details = Array.isArray(body?.details)
    ? body.details.map((d) => text(d, 40)).filter(Boolean).slice(0, 6)
    : [];
  const photo = await saveImage(image);
  const now = Date.now();

  const item = await update<Item>((state) => {
    const created: Item = {
      id: crypto.randomUUID(),
      name,
      category,
      description: text(body?.description, 240),
      details,
      photos: [photo],
      count: 0,
      createdAt: now,
      lastCheckedAt: now,
    };
    state.items.push(created);
    logEvent(state, {
      at: now,
      type: "register",
      itemId: created.id,
      itemName: created.name,
      image: photo,
      lines: [`Category: ${category}`, ...(details.length ? [`Details: ${details.join(", ")}`] : [])],
    });
    return created;
  });

  return Response.json(item, { status: 201 });
}
