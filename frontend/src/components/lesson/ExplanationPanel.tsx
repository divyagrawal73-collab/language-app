"use client";

import { useMemo, useState } from "react";

interface ExplanationPanelProps {
  explanation: string;
}

export default function ExplanationPanel({ explanation }: ExplanationPanelProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const hasSpeechSynthesis = useMemo(() => {
    return typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined";
  }, []);

  const handleReadAloud = () => {
    if (!hasSpeechSynthesis) {
      return;
    }

    const utterance = new SpeechSynthesisUtterance();
    utterance.text = explanation;
    utterance.onend = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleStop = () => {
    if (!hasSpeechSynthesis) {
      return;
    }
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-medium text-gray-900">Explanation</h2>
        {hasSpeechSynthesis ? (
          isSpeaking ? (
            <button
              type="button"
              onClick={handleStop}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReadAloud}
              className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Read aloud
            </button>
          )
        ) : null}
      </div>

      <div className="border-l-4 border-indigo-500 pl-4">
        <p className="whitespace-pre-line text-sm leading-6 text-gray-800">{explanation}</p>
      </div>
    </section>
  );
}
