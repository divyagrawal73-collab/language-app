import type { LessonSkeleton } from "../types/lessonSkeleton";

export function generateExplanation(lesson: LessonSkeleton): string {
  return [
    "/no_think",
    "Role:",
    "You are a language tutor creating beginner-friendly lesson explanations.",
    "",
    "Task:",
    `Explain the lesson concept for "${lesson.title}" in a way suitable for guided learning.`,
    "",
    "Context:",
    `Language: ${lesson.language}`,
    `Difficulty: ${lesson.difficulty}`,
    `Concepts: ${lesson.concepts.join(", ")}`,
    `Objectives: ${lesson.learning_objectives.join("; ")}`,
    "",
    "Constraints:",
    "- Keep the explanation simple and clear.",
    "- Avoid jargon and overly technical grammar terms.",
    "- Stay aligned with beginner-level learners.",
    "- Keep it concise and focused on the listed concepts.",
    "",
    "Output format:",
    "Clear explanation paragraph",
  ].join("\n");
}

export function buildExamplesPrompt(lesson: LessonSkeleton): string {
  return [
    "/no_think",
    "Role:",
    "You are a language tutor creating short beginner-friendly examples.",
    "",
    "Task:",
    `Generate exactly 3 short example sentences illustrating the lesson "${lesson.title}" and its concepts.`,
    "",
    "Context:",
    `Language: ${lesson.language}`,
    `Difficulty: ${lesson.difficulty}`,
    `Concepts: ${lesson.concepts.join(", ")}`,
    `Objectives: ${lesson.learning_objectives.join("; ")}`,
    "",
    "Output requirements:",
    '- Respond with only a valid JSON array of exactly 3 strings, e.g. ["...", "...", "..."].',
    "- Absolutely nothing else: no markdown fences, no explanation, no preamble.",
  ].join("\n");
}

export function buildExercisesPrompt(lesson: LessonSkeleton): string {
  return [
    "/no_think",
    "Role:",
    "You are a language tutor creating beginner-friendly exercises.",
    "",
    "Task:",
    `Generate exactly 3 exercises for the lesson "${lesson.title}".`,
    "",
    "Context:",
    `Language: ${lesson.language}`,
    `Difficulty: ${lesson.difficulty}`,
    `Concepts: ${lesson.concepts.join(", ")}`,
    `Objectives: ${lesson.learning_objectives.join("; ")}`,
    "",
    "Output requirements:",
    "- Respond with only a valid JSON array of exactly 3 objects.",
    "- Each object must have fields:",
    '  - "type": one of "fill_in_blank", "short_answer", "multiple_choice"',
    '  - "question": string',
    '  - "answer": string',
    "- Absolutely nothing else: only valid JSON, no markdown fences, no explanation, no preamble.",
  ].join("\n");
}
