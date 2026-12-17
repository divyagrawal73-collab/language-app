export interface LessonSkeleton {
  lesson_id: string;
  language: string;
  type: "grammar" | "vocabulary" | "speaking";
  difficulty: number;
  learning_objectives: string[];
  concepts: string[];
  depends_on: string[];

  // keep minimal metadata for future prompts
  title: string;
}
