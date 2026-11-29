import { parseJpeg, readState } from "../../../lib/db";
import { askJson, jpeg, type Part } from "../../../lib/gemini";
import { catalogParts, SAME_ITEM_RULE } from "../../../lib/match";
import { CATEGORIES, type IdentifyResult, type Proposal } from "../../../lib/types";

const MIN_MATCH = 0.6;

const DESCRIBE =
  "Identify the single main object in the new photo. " +
  "found: false if there is no clear object (only background, hands or a person). " +
  "name: short and specific, as on a shelf label, with size or spec when visible (e.g. '10 mm combination spanner'). " +
  `category: one of ${CATEGORIES.join(", ")}. ` +
  "description: one sentence on how to recognise it. " +
  "details: up to 4 short visible attributes such as brand, size, material, colour.";

const SCHEMA = {
  type: "object",
  properties: {
    found: { type: "boolean" },
    name: { type: "string" },
    category: { type: "string", enum: [...CATEGORIES] },
    description: { type: "string" },
    details: { type: "array", items: { type: "string" }, maxItems: 4 },
    match_id: { type: "string" },
    match_confidence: { type: "number" },
  },
  required: ["found", "name", "category", "description", "details", "match_id", "match_confidence"],
};

type Answer = Proposal & { match_id: string; match_confidence: number };

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { image?: unknown } | null;
  const image = parseJpeg(body?.image);
  if (!image) return Response.json({ error: "No image received." }, { status: 400 });

  const { items } = await readState();
  const parts: Part[] = [];
  if (items.length) {
    parts.push(...(await catalogParts(items)), { text: "New photo:" }, jpeg(image));
    parts.push({
      text:
        "You catalogue items in a workshop: tools, parts, consumables and equipment. " +
        "Above is the existing catalog: each entry has an id, a name and a reference photo. " +
        DESCRIBE +
        " Also check whether the new photo shows an item that is already in the catalog. " +
        `${SAME_ITEM_RULE} ` +
        "match_id: that entry's id, or an empty string if it is not in the catalog. match_confidence: 0 to 1.",
    });
  } else {
    parts.push(jpeg(image), {
      text:
        "You catalogue items in a workshop: tools, parts, consumables and equipment. " +
        DESCRIBE +
        " The catalog is empty, so match_id is an empty string and match_confidence is 0.",
    });
  }

  let answer: Answer;
  try {
    answer = await askJson<Answer>(parts, SCHEMA);
  } catch (e) {
    console.error("Identify failed:", e);
    return Response.json({ error: "Gemini didn't answer." }, { status: 502 });
  }

  const matched =
    answer.found && answer.match_id && answer.match_confidence >= MIN_MATCH
      ? items.find((i) => i.id === answer.match_id)
      : undefined;
  const { match_id: _id, match_confidence: confidence, ...proposal } = answer;
  void _id;

  return Response.json({
    ...proposal,
    match: matched ? { item: matched, confidence } : null,
  } satisfies IdentifyResult);
}
