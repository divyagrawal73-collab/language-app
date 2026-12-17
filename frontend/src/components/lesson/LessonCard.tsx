"use client";

import Link from "next/link";
import type { LessonMeta } from "@/types/lesson";

interface LessonCardProps {
  lesson: LessonMeta;
  lang: string;
}

const badgeClasses: Record<LessonMeta["type"], string> = {
  grammar: "bg-blue-100 text-blue-700",
  vocabulary: "bg-green-100 text-green-700",
  speaking: "bg-orange-100 text-orange-700",
};

export default function LessonCard({ lesson, lang }: LessonCardProps) {
  const difficultyDots = Array.from({ length: 5 }, (_, index) => index < lesson.difficulty);

  return (
    <Link
      href={`/${lang}/lesson/${lesson.lesson_id}`}
      className="block rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:bg-gray-50"
    >
      <article className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-medium text-gray-900">{lesson.title}</h3>
          <span
            className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${badgeClasses[lesson.type]}`}
          >
            {lesson.type}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {difficultyDots.map((filled, index) => (
            <span
              key={`${lesson.lesson_id}-difficulty-${index}`}
              className={`h-2.5 w-2.5 rounded-full ${filled ? "bg-gray-800" : "bg-gray-300"}`}
            />
          ))}
        </div>
      </article>
    </Link>
  );
}
