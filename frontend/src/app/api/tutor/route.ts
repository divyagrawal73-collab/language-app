interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

interface TutorRequestBody {
  lessonContext: string;
  conversationHistory: ConversationTurn[];
  userMessage: string;
}

function buildPrompt(body: TutorRequestBody): string {
  const historyLines = body.conversationHistory.map((turn) =>
    turn.role === "user" ? `User: ${turn.content}` : `Assistant: ${turn.content}`,
  );

  return [
    "/no_think",
    "System:",
    "You are a patient, encouraging language tutor. You help learners understand and practice the current lesson context.",
    `Current lesson context: ${body.lessonContext}`,
    "",
    "Conversation history:",
    ...historyLines,
    `User: ${body.userMessage}`,
    "Assistant:",
  ].join("\n");
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as TutorRequestBody;
  const prompt = buildPrompt(body);

  let ollamaResponse: Response;
  try {
    ollamaResponse = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "qwen3:8b",
        prompt,
        stream: true,
      }),
    });
  } catch {
    return Response.json(
      {
        error:
          "AI tutor unavailable — make sure Ollama is running with qwen3:8b loaded",
      },
      { status: 503 },
    );
  }

  if (!ollamaResponse.ok || !ollamaResponse.body) {
    return Response.json(
      {
        error:
          "AI tutor unavailable — make sure Ollama is running with qwen3:8b loaded",
      },
      { status: 503 },
    );
  }

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const reader = ollamaResponse.body.getReader();
  let buffer = "";

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) {
              continue;
            }

            try {
              const parsed = JSON.parse(trimmed) as { response?: string };
              if (typeof parsed.response === "string" && parsed.response.length > 0) {
                controller.enqueue(encoder.encode(parsed.response));
              }
            } catch {
              // Ignore malformed streaming chunks and continue processing.
            }
          }
        }

        const finalChunk = buffer.trim();
        if (finalChunk) {
          try {
            const parsed = JSON.parse(finalChunk) as { response?: string };
            if (typeof parsed.response === "string" && parsed.response.length > 0) {
              controller.enqueue(encoder.encode(parsed.response));
            }
          } catch {
            // Ignore malformed trailing chunk.
          }
        }

        controller.close();
      } catch (error) {
        controller.error(error);
      } finally {
        reader.releaseLock();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
