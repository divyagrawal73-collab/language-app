import Link from "next/link";
import ExerciseBlock from "@/components/lesson/ExerciseBlock";
import ExplanationPanel from "@/components/lesson/ExplanationPanel";
import TutorChat from "@/components/lesson/TutorChat";
import { getAllLessonMeta, getLessonById } from "@/lib/lessonLoader";
import type { LessonMeta } from "@/types/lesson";

interface LessonPageProps {
  params: {
    lang: string;
    lessonId: string;
  };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const lesson = await getLessonById(params.lang, params.lessonId);

  if (!lesson) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-8">
        <Link href={`/${params.lang}`} className="text-sm text-gray-600 hover:text-gray-900">
          ← Back
        </Link>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
          Lesson content not found — run npm run generate:content from the project root first
        </div>
      </main>
    );
  }

  const allMeta = await getAllLessonMeta(params.lang);
  const lessonMeta =
    allMeta.find((item) => item.lesson_id === lesson.lesson_id) ??
    ({
      lesson_id: lesson.lesson_id,
      language: lesson.language,
      type: "grammar",
      difficulty: 1,
      learning_objectives: [],
      concepts: [],
      depends_on: [],
      title: lesson.lesson_id,
    } satisfies LessonMeta);
  const pageTitle = lessonMeta.title;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <Link href={`/${params.lang}`} className="text-sm text-gray-600 hover:text-gray-900">
        ← Back
      </Link>

      <h1 className="text-2xl font-semibold text-gray-900">{pageTitle}</h1>

      <ExplanationPanel explanation={lesson.explanation} />

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Examples</h2>
        <div className="flex flex-col gap-3">
          {lesson.examples.map((example, index) => (
            <div key={`${lesson.lesson_id}-example-${index}`} className="rounded-lg border border-gray-200 bg-white p-3">
              <p className="text-sm text-gray-800">{example}</p>
            </div>
          ))}
        </div>
      </section>

      <ExerciseBlock exercises={lesson.exercises} />
      <TutorChat lessonMeta={lessonMeta} />
    </main>
  );
}
