const OLLAMA_URL = "http://localhost:11434/api/generate";
const OLLAMA_NOT_RUNNING_ERROR =
  "Ollama is not running — start it with: ollama serve";

interface OllamaGenerateResponse {
  response?: unknown;
}

export async function askOllama(prompt: string): Promise<string> {
  let response: Response;

  try {
    response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "qwen3:8b",
        prompt,
        stream: false,
      }),
    });
  } catch {
    throw new Error(OLLAMA_NOT_RUNNING_ERROR);
  }

  if (!response.ok) {
    throw new Error(OLLAMA_NOT_RUNNING_ERROR);
  }

  let payload: OllamaGenerateResponse;
  try {
    payload = (await response.json()) as OllamaGenerateResponse;
  } catch {
    throw new Error(OLLAMA_NOT_RUNNING_ERROR);
  }

  if (typeof payload.response !== "string") {
    throw new Error(OLLAMA_NOT_RUNNING_ERROR);
  }

  return payload.response;
}
