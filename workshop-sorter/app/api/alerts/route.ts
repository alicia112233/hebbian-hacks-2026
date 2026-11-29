import { logEvent, update } from "../../../lib/db";

export async function DELETE() {
  try {
    await update((state) => {
      const cleared = state.alerts.length;
      state.alerts = [];
      if (cleared) {
        logEvent(state, {
          type: "clear",
          itemId: null,
          itemName: null,
          image: null,
          note: `Manager log cleared (${cleared} alert${cleared === 1 ? "" : "s"})`,
        });
      }
    });
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error("Clear manager log failed:", e);
    return Response.json({ error: "Couldn't clear the log. Please try again." }, { status: 500 });
  }
}
