export interface GeneratedExercise {
  type: "fill_in_blank" | "short_answer" | "multiple_choice";
  question: string;
  answer: string;
}

export interface GeneratedLesson {
  lesson_id: string;
  language: string;
  explanation: string;
  examples: string[];
  exercises: GeneratedExercise[];
}

export interface LessonMeta {
  lesson_id: string;
  language: string;
  type: "grammar" | "vocabulary" | "speaking";
  difficulty: number;
  learning_objectives: string[];
  concepts: string[];
  depends_on: string[];
  title: string;
}
