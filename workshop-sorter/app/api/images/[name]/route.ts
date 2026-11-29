import type { NextRequest } from "next/server";
import { loadImage } from "../../../../lib/db";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/images/[name]">) {
  const { name } = await ctx.params;
  const data = await loadImage(name);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
