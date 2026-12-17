export interface GeneratedLessonContent {
  explanation: string;
  examples: string[];
  exercises: Array<{
    type: string;
    question: string;
    answer: string;
  }>;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateGeneratedContent(
  content: GeneratedLessonContent,
): ValidationResult {
  const errors: string[] = [];

  if (!content.explanation || content.explanation.trim().length === 0) {
    errors.push("Missing explanation.");
  }

  if (!Array.isArray(content.examples) || content.examples.length < 3) {
    errors.push("Examples must contain at least 3 items.");
  }

  if (!Array.isArray(content.exercises) || content.exercises.length < 3) {
    errors.push("Exercises must contain at least 3 items.");
  } else {
    for (let i = 0; i < content.exercises.length; i += 1) {
      const exercise = content.exercises[i];
      if (!exercise.type || exercise.type.trim().length === 0) {
        errors.push(`Exercise ${i} missing type.`);
      }
      if (!exercise.question || exercise.question.trim().length === 0) {
        errors.push(`Exercise ${i} missing question.`);
      }
      if (!exercise.answer || exercise.answer.trim().length === 0) {
        errors.push(`Exercise ${i} missing answer.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
