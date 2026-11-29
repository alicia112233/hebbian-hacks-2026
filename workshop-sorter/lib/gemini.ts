const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";

export type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string };
};

export const jpeg = (data: string): Part => ({ inline_data: { mime_type: "image/jpeg", data } });

/** Calls Gemini with a JSON schema and returns the parsed object. Throws on any failure. */
export async function askJson<T>(parts: Part[], schema: object): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set.");

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        thinkingConfig: { thinkingLevel: "low" },
      },
    }),
  });

  let json: GeminiResponse = {};
  try {
    json = (await res.json()) as GeminiResponse;
  } catch {
    /* non-JSON body */
  }
  if (!res.ok) {
    console.error(`Gemini error ${res.status}:`, json.error?.message);
    throw new Error(`Gemini error ${res.status}`);
  }
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  return JSON.parse(text) as T;
}
