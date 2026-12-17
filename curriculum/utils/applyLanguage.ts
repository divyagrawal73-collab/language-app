import type { Lesson } from "../schema/curriculum.types";
import type { LessonSkeleton } from "../../content/types/lessonSkeleton";

interface LessonOverride {
  concepts_override?: string[];
}

interface VocabularyConceptEntry {
  words?: string[];
}

type LessonVocabulary = Record<string, VocabularyConceptEntry>;

export interface LanguageConfig {
  lesson_overrides?: Record<string, LessonOverride>;
  vocabulary?: Record<string, LessonVocabulary>;
}

export function applyLanguage(
  lessons: Lesson[],
  languageConfig: LanguageConfig,
  languageCode: string,
): LessonSkeleton[] {
  return lessons.map((lesson) => {
    const base: LessonSkeleton = {
      lesson_id: lesson.id,
      language: languageCode,
      type: lesson.type,
      difficulty: lesson.difficulty,
      learning_objectives: [...lesson.learning_objectives],
      concepts: [...lesson.concepts],
      depends_on: [...lesson.depends_on],
      title: lesson.title,
    };

    const override = languageConfig.lesson_overrides?.[lesson.id];
    if (override?.concepts_override && override.concepts_override.length > 0) {
      base.concepts = [...override.concepts_override];
    }

    if (lesson.type === "vocabulary") {
      const vocabularyForLesson = languageConfig.vocabulary?.[lesson.id];
      if (vocabularyForLesson) {
        base.concepts = base.concepts.map((concept) => {
          const entry = vocabularyForLesson[concept];
          const words = entry?.words ?? [];
          if (words.length === 0) {
            return concept;
          }
          return `${concept} (${words.join(", ")})`;
        });
      }
    }

    return base;
  });
}
