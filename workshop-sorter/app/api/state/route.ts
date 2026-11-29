import { readState } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const { items, scans, alerts } = await readState();
  return Response.json({ items, scans: scans.slice(-50), alerts: alerts.slice(-50) });
}
