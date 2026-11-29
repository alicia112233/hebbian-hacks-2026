import { readState } from "../../../lib/db";

export const dynamic = "force-dynamic";

/** The event log, newest first. */
export async function GET() {
  const { events } = await readState();
  return Response.json({ events: events.slice(-2000).reverse() });
}
