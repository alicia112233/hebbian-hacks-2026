import { loadImage } from "./db";
import { jpeg, type Part } from "./gemini";
import type { Item } from "./types";

export const MAX_REFERENCES = 40;

/** Prompt parts listing each catalog entry (id, name, description) with its reference photo. */
export async function catalogParts(items: Item[]): Promise<Part[]> {
  const parts: Part[] = [];
  for (const item of items.slice(0, MAX_REFERENCES)) {
    parts.push({ text: `Catalog entry id=${item.id} name="${item.name}" (${item.category}). ${item.description}` });
    const ref = item.photos[0] ? await loadImage(item.photos[0]) : null;
    if (ref) parts.push(jpeg(ref.toString("base64")));
  }
  return parts;
}

export const SAME_ITEM_RULE =
  "Same item means the same type and, where visible, the same size or model. Different angle, lighting or background is fine.";
