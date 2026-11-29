const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
const PROMPT =
  "We are playing charades. The person in this 5-second video acts out an action without words. " +
  "Guess the action. Reply with only the action, 1-5 words.";

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string };
};

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail(500, "GEMINI_API_KEY is not set.");

  const video = (await request.formData().catch(() => null))?.get("video");
  if (!(video instanceof File) || video.size === 0) return fail(400, "No video received.");

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inline_data: {
                  mime_type: (video.type || "video/webm").split(";")[0],
                  data: Buffer.from(await video.arrayBuffer()).toString("base64"),
                },
                video_metadata: { fps: 5 },
              },
              { text: PROMPT },
            ],
          },
        ],
        generationConfig: { thinkingConfig: { thinkingLevel: "low" } },
      }),
    });
  } catch (e) {
    console.error("Gemini unreachable:", e);
    return fail(502, "Gemini unreachable.");
  }

  let json: GeminiResponse = {};
  try {
    json = (await res.json()) as GeminiResponse;
  } catch {
    /* non-JSON body; handled below */
  }
  if (!res.ok) {
    console.error(`Gemini error ${res.status}:`, json.error?.message);
    return fail(502, "Gemini request failed.");
  }

  const guess = json.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim()
    .replace(/[.!"]+$/, "");
  if (!guess) return fail(502, "Gemini gave no guess.");

  return Response.json({ guess });
}
