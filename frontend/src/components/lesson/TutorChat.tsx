"use client";

import { useState } from "react";
import type { LessonMeta } from "@/types/lesson";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface TutorChatProps {
  lessonMeta: LessonMeta;
}

export default function TutorChat({ lessonMeta }: TutorChatProps) {
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleSend = async () => {
    const userMessage = input.trim();
    if (!userMessage || isStreaming) {
      return;
    }

    setInput("");

    const userTurn: ChatMessage = { role: "user", content: userMessage };
    const historyWithUser = [...messages, userTurn];
    const conversationHistory = historyWithUser.slice(-10);

    setMessages((prev) => [...prev, userTurn, { role: "assistant", content: "" }]);
    setIsStreaming(true);

    try {
      const lessonContext = `Lesson: ${lessonMeta.title}. Concepts: ${lessonMeta.concepts.join(", ")}. Objectives: ${lessonMeta.learning_objectives.join("; ")}`;

      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonContext,
          conversationHistory,
          userMessage,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Tutor unavailable");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) {
          continue;
        }

        setMessages((prev) => {
          if (prev.length === 0) {
            return prev;
          }
          const next = [...prev];
          const lastIndex = next.length - 1;
          const last = next[lastIndex];
          if (last.role !== "assistant") {
            return prev;
          }
          next[lastIndex] = { ...last, content: `${last.content}${chunk}` };
          return next;
        });
      }
    } catch {
      setMessages((prev) => {
        const next = [...prev];
        if (next.length > 0 && next[next.length - 1].role === "assistant") {
          next[next.length - 1] = {
            role: "assistant",
            content: "Sorry, the tutor is unavailable — make sure Ollama is running.",
          };
          return next;
        }
        return [
          ...next,
          {
            role: "assistant",
            content: "Sorry, the tutor is unavailable — make sure Ollama is running.",
          },
        ];
      });
    } finally {
      setIsStreaming(false);
    }
  };

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="w-fit rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
      >
        Ask the tutor ↗
      </button>
    );
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-medium text-gray-900">Tutor chat</h2>
        {isStreaming ? (
          <span className="inline-flex items-center gap-2 text-sm text-gray-600">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500" />
            Thinking
          </span>
        ) : null}
      </div>

      <div className="mb-3 h-[360px] overflow-y-auto rounded-md border border-gray-200 bg-gray-50 p-3">
        <div className="flex flex-col gap-3">
          {messages.length === 0 ? (
            <p className="text-sm text-gray-500">Ask anything about this lesson to get started.</p>
          ) : null}

          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`max-w-[90%] rounded-md px-3 py-2 text-sm ${
                message.role === "user"
                  ? "ml-auto bg-indigo-600 text-white"
                  : "mr-auto bg-white text-gray-800"
              }`}
            >
              {message.content || (isStreaming && index === messages.length - 1 ? "..." : "")}
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void handleSend();
            }
          }}
          placeholder="Ask a question about this lesson..."
          disabled={isStreaming}
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 disabled:bg-gray-100"
        />
        <button
          type="button"
          onClick={() => void handleSend()}
          disabled={isStreaming || input.trim().length === 0}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          Send
        </button>
      </div>
    </section>
  );
}
