import LessonCard from "@/components/lesson/LessonCard";
import { getAllLessonMeta } from "@/lib/lessonLoader";
import type { LessonMeta } from "@/types/lesson";

interface LanguagePageProps {
  params: {
    lang: string;
  };
}

function toModuleName(lessonId: string): string {
  const parts = lessonId.split("-");
  return parts[1] ?? "general";
}

function capitalize(value: string): string {
  return value.length > 0 ? value[0].toUpperCase() + value.slice(1) : value;
}

export default async function LanguagePage({ params }: LanguagePageProps) {
  const lessons = await getAllLessonMeta(params.lang);

  const groupedLessons = lessons.reduce<Record<string, LessonMeta[]>>((acc, lesson) => {
    const moduleName = toModuleName(lesson.lesson_id);
    if (!acc[moduleName]) {
      acc[moduleName] = [];
    }
    acc[moduleName].push(lesson);
    return acc;
  }, {});

  const moduleEntries = Object.entries(groupedLessons);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-8">
      {moduleEntries.map(([moduleName, moduleLessons]) => (
        <section key={moduleName} className="flex flex-col gap-3">
          <header className="flex flex-col gap-1">
            <h2 className="text-lg font-medium">{capitalize(moduleName)}</h2>
            <p className="text-sm text-gray-600">{moduleLessons.length} lessons</p>
          </header>

          <div className="flex flex-col gap-3">
            {moduleLessons.map((lesson) => (
              <LessonCard key={lesson.lesson_id} lesson={lesson} lang={params.lang} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
