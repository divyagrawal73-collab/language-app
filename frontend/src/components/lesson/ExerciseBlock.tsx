"use client";

import { useMemo, useState } from "react";
import ProgressBar from "@/components/ui/ProgressBar";
import type { GeneratedExercise } from "@/types/lesson";

interface ExerciseBlockProps {
  exercises: GeneratedExercise[];
}

type CheckState = "idle" | "correct" | "incorrect";

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function ExerciseBlock({ exercises }: ExerciseBlockProps) {
  const [answers, setAnswers] = useState<string[]>(() => exercises.map(() => ""));
  const [checkStates, setCheckStates] = useState<CheckState[]>(() =>
    exercises.map(() => "idle"),
  );

  const optionsByIndex = useMemo(() => {
    return exercises.map((exercise, index) => {
      if (exercise.type !== "multiple_choice") {
        return [];
      }

      const otherAnswers = exercises
        .filter((_, itemIndex) => itemIndex !== index)
        .map((item) => item.answer);

      const distractors: string[] = [];
      while (distractors.length < 3) {
        if (otherAnswers.length === 0) {
          distractors.push(`Option ${distractors.length + 1}`);
        } else {
          distractors.push(otherAnswers[distractors.length % otherAnswers.length]);
        }
      }

      return shuffle([exercise.answer, ...distractors]);
    });
  }, [exercises]);

  const completed = checkStates.filter((state) => state === "correct").length;

  const updateAnswer = (index: number, value: string) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const checkAnswer = (index: number) => {
    if (checkStates[index] === "correct") {
      return;
    }

    const given = answers[index]?.trim().toLowerCase();
    const expected = exercises[index].answer.trim().toLowerCase();
    const isCorrect = given === expected;

    setCheckStates((prev) => {
      const next = [...prev];
      next[index] = isCorrect ? "correct" : "incorrect";
      return next;
    });
  };

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-medium">Exercises</h2>
      <ProgressBar completed={completed} total={exercises.length} />

      <div className="flex flex-col gap-4">
        {exercises.map((exercise, index) => {
          const isCorrect = checkStates[index] === "correct";
          const isIncorrect = checkStates[index] === "incorrect";

          return (
            <article
              key={`${exercise.type}-${index}`}
              className="rounded-lg border border-gray-200 bg-white p-4"
            >
              <p className="mb-3 text-sm font-medium text-gray-900">{exercise.question}</p>

              {exercise.type === "multiple_choice" ? (
                <div className="mb-3 flex flex-col gap-2">
                  {optionsByIndex[index].map((option, optionIndex) => (
                    <label key={`${index}-${optionIndex}-${option}`} className="flex items-center gap-2 text-sm text-gray-800">
                      <input
                        type="radio"
                        name={`exercise-${index}`}
                        value={option}
                        checked={answers[index] === option}
                        onChange={(event) => updateAnswer(index, event.target.value)}
                        disabled={isCorrect}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  value={answers[index]}
                  onChange={(event) => updateAnswer(index, event.target.value)}
                  disabled={isCorrect}
                  className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => checkAnswer(index)}
                  disabled={isCorrect}
                  className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  Check
                </button>

                {isCorrect ? (
                  <p className="text-sm font-medium text-green-700">Correct ✓</p>
                ) : null}

                {isIncorrect ? (
                  <p className="text-sm font-medium text-amber-700">
                    Not quite — the answer was: {exercise.answer}
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
