"use client";

import { useMemo, useState } from "react";

interface SpeakingPracticeProps {
  prompt: string;
}

interface SpeechRecognitionResultEventLike extends Event {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
    SpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(" ")
    .map((word) => word.trim())
    .filter(Boolean);
}

export default function SpeakingPractice({ prompt }: SpeakingPracticeProps) {
  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);

  const isSupported =
    typeof window !== "undefined" &&
    (typeof window.SpeechRecognition !== "undefined" ||
      typeof window.webkitSpeechRecognition !== "undefined");

  const promptWords = useMemo(() => tokenize(prompt), [prompt]);
  const transcriptWords = useMemo(() => tokenize(transcript), [transcript]);
  const transcriptWordSet = useMemo(() => new Set(transcriptWords), [transcriptWords]);

  const matchingWords = promptWords.filter((word) => transcriptWordSet.has(word)).length;
  const score = promptWords.length === 0 ? 0 : Math.round((matchingWords / promptWords.length) * 100);

  const startRecognition = () => {
    if (!isSupported) {
      return;
    }

    const SpeechRecognitionCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);

    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript ?? "";
      setTranscript(text);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const resetState = () => {
    setTranscript("");
    setIsListening(false);
  };

  if (!isSupported) {
    return (
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="mb-2 text-lg font-medium text-gray-900">Speaking practice</h2>
        <p className="text-sm text-gray-700">
          Speech recognition is not supported in this browser
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="mb-2 text-lg font-medium text-gray-900">Speaking practice</h2>
      <p className="mb-3 text-sm text-gray-700">Repeat aloud: {prompt}</p>

      <div className="mb-4 flex items-center gap-2">
        <button
          type="button"
          onClick={startRecognition}
          disabled={isListening}
          className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {isListening ? "Listening..." : "Start recording"}
        </button>
        <button
          type="button"
          onClick={resetState}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Try again
        </button>
      </div>

      <div className="mb-3 rounded-md bg-gray-50 p-3 text-sm text-gray-800">
        <p className="font-medium">Transcript</p>
        <p className="mt-1">{transcript || "No speech detected yet."}</p>
      </div>

      <p className="mb-2 text-sm font-medium text-gray-800">Score: {score}%</p>

      <div className="flex flex-wrap gap-2">
        {promptWords.map((word, index) => {
          const detected = transcriptWordSet.has(word);
          return (
            <span
              key={`${word}-${index}`}
              className={`rounded px-2 py-1 text-sm ${
                detected ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              }`}
            >
              {word}
            </span>
          );
        })}
      </div>
    </section>
  );
}
