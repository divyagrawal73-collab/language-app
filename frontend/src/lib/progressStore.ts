"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "lingua_progress";

type ProgressRecord = Record<string, boolean>;

function buildKey(lang: string, lessonId: string): string {
  return `${lang}:${lessonId}`;
}

function readProgressStore(): ProgressRecord {
  if (typeof window === "undefined") {
    return {};
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw) as ProgressRecord;
  } catch {
    return {};
  }
}

function writeProgressStore(store: ProgressRecord): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function markLessonComplete(lang: string, lessonId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  const store = readProgressStore();
  store[buildKey(lang, lessonId)] = true;
  writeProgressStore(store);
}

export function isLessonComplete(lang: string, lessonId: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const store = readProgressStore();
  return Boolean(store[buildKey(lang, lessonId)]);
}

export function getCompletedLessons(lang: string): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  const store = readProgressStore();
  const prefix = `${lang}:`;

  return Object.entries(store)
    .filter(([key, value]) => key.startsWith(prefix) && value)
    .map(([key]) => key.slice(prefix.length));
}

export function useProgress(
  lang: string,
): { completedIds: string[]; markComplete: (id: string) => void } {
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    setCompletedIds(getCompletedLessons(lang));
  }, [lang]);

  const markComplete = (id: string) => {
    markLessonComplete(lang, id);
    setCompletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return { completedIds, markComplete };
}
