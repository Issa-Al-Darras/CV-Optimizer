const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

export function getOutputText(responseBody: unknown) {
  const body = responseBody as { output_text?: string; output?: Array<{ content?: Array<{ type?: string; text?: string }> }> };

  if (body.output_text) return body.output_text;

  return (
    body.output
      ?.flatMap((item) => item.content || [])
      .find((content) => content.type === "output_text" && typeof content.text === "string")?.text || ""
  );
}

export async function createStructuredResponse<T>({
  instructions,
  input,
  name,
  schema
}: {
  instructions: string;
  input: string;
  name: string;
  schema: object;
}) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured. Add it to .env.local before generating.");
  }

  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      instructions,
      input: [
        {
          role: "user",
          content: [{ type: "input_text", text: input }]
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name,
          strict: true,
          schema
        }
      }
    })
  });

  const responseBody = await response.json();

  if (!response.ok) {
    throw new Error(responseBody?.error?.message || "OpenAI generation failed.");
  }

  const outputText = getOutputText(responseBody);

  if (!outputText) {
    throw new Error("OpenAI returned no structured output.");
  }

  return JSON.parse(outputText) as T;
}
