import type { Curriculum, Lesson, LessonId } from "./curriculum.types";

export interface ValidationError {
  code:
    | "DUPLICATE_LESSON_ID"
    | "INVALID_DEPENDENCY_REFERENCE"
    | "CIRCULAR_DEPENDENCY"
    | "DIFFICULTY_PROGRESSION_JUMP"
    | "DEPENDENCY_DIFFICULTY_VIOLATION"
    | "INVALID_ORDER_SEQUENCE"
    | "EXCESSIVE_DEPENDENCY_DEPTH";
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

interface LessonWithContext {
  lesson: Lesson;
  levelId: string;
  moduleId: string;
  unitId: string;
}

export function validateCurriculum(curriculum: Curriculum): ValidationResult {
  const errors: ValidationError[] = [];
  const lessonsById = new Map<LessonId, LessonWithContext>();
  const duplicateIds = new Set<LessonId>();

  for (const level of curriculum.levels) {
    for (const module of level.modules) {
      for (const unit of module.units) {
        for (const lesson of unit.lessons) {
          if (lessonsById.has(lesson.id)) {
            duplicateIds.add(lesson.id);
            continue;
          }
          lessonsById.set(lesson.id, {
            lesson,
            levelId: level.id,
            moduleId: module.id,
            unitId: unit.id,
          });
        }
      }
    }
  }

  for (const duplicateId of duplicateIds) {
    errors.push({
      code: "DUPLICATE_LESSON_ID",
      message: `Duplicate lesson id found: "${duplicateId}". Lesson IDs must be globally unique.`,
    });
  }

  for (const [lessonId, lessonCtx] of lessonsById.entries()) {
    for (const dependencyId of lessonCtx.lesson.depends_on) {
      if (!lessonsById.has(dependencyId)) {
        errors.push({
          code: "INVALID_DEPENDENCY_REFERENCE",
          message: `Lesson "${lessonId}" in level "${lessonCtx.levelId}", module "${lessonCtx.moduleId}", unit "${lessonCtx.unitId}" depends on missing lesson "${dependencyId}".`,
        });
        continue;
      }

      const dependencyLesson = lessonsById.get(dependencyId);
      if (
        dependencyLesson &&
        dependencyLesson.lesson.difficulty > lessonCtx.lesson.difficulty
      ) {
        errors.push({
          code: "DEPENDENCY_DIFFICULTY_VIOLATION",
          message: `Lesson "${lessonId}" (difficulty ${lessonCtx.lesson.difficulty}) depends on "${dependencyId}" (difficulty ${dependencyLesson.lesson.difficulty}), which is higher and not allowed.`,
        });
      }
    }
  }

  detectCircularDependencies(lessonsById, errors);
  validateDifficultyProgression(curriculum, errors);
  validateLessonOrderSequence(curriculum, errors);
  validateDependencyDepth(lessonsById, errors, 3);

  return {
    valid: errors.length === 0,
    errors,
  };
}

function detectCircularDependencies(
  lessonsById: Map<LessonId, LessonWithContext>,
  errors: ValidationError[],
): void {
  const visiting = new Set<LessonId>();
  const visited = new Set<LessonId>();
  const cyclesReported = new Set<string>();

  const walk = (lessonId: LessonId, path: LessonId[]): void => {
    if (visiting.has(lessonId)) {
      const cycleStartIndex = path.indexOf(lessonId);
      const cyclePath = [...path.slice(cycleStartIndex), lessonId];
      const cycleKey = cyclePath.join(" -> ");

      if (!cyclesReported.has(cycleKey)) {
        cyclesReported.add(cycleKey);
        errors.push({
          code: "CIRCULAR_DEPENDENCY",
          message: `Circular dependency detected: ${cyclePath.join(" -> ")}.`,
        });
      }
      return;
    }

    if (visited.has(lessonId)) {
      return;
    }

    visiting.add(lessonId);
    path.push(lessonId);

    const lessonCtx = lessonsById.get(lessonId);
    if (lessonCtx) {
      for (const dependencyId of lessonCtx.lesson.depends_on) {
        if (!lessonsById.has(dependencyId)) {
          continue;
        }
        walk(dependencyId, path);
      }
    }

    path.pop();
    visiting.delete(lessonId);
    visited.add(lessonId);
  };

  for (const lessonId of lessonsById.keys()) {
    if (!visited.has(lessonId)) {
      walk(lessonId, []);
    }
  }
}

function validateDifficultyProgression(
  curriculum: Curriculum,
  errors: ValidationError[],
): void {
  for (const level of curriculum.levels) {
    for (const module of level.modules) {
      for (const unit of module.units) {
        const orderedLessons = [...unit.lessons].sort((a, b) => a.order - b.order);

        for (let i = 1; i < orderedLessons.length; i += 1) {
          const previousLesson = orderedLessons[i - 1];
          const currentLesson = orderedLessons[i];
          const jump = Math.abs(currentLesson.difficulty - previousLesson.difficulty);

          if (jump > 1) {
            errors.push({
              code: "DIFFICULTY_PROGRESSION_JUMP",
              message: `Difficulty jump in unit "${unit.id}" between "${previousLesson.id}" (${previousLesson.difficulty}) and "${currentLesson.id}" (${currentLesson.difficulty}). Maximum allowed jump is 1.`,
            });
          }
        }
      }
    }
  }
}

function validateLessonOrderSequence(
  curriculum: Curriculum,
  errors: ValidationError[],
): void {
  for (const level of curriculum.levels) {
    for (const module of level.modules) {
      for (const unit of module.units) {
        const orderedLessons = [...unit.lessons].sort((a, b) => a.order - b.order);

        for (let i = 0; i < orderedLessons.length; i += 1) {
          const expectedOrder = i + 1;
          const lesson = orderedLessons[i];

          if (lesson.order !== expectedOrder) {
            errors.push({
              code: "INVALID_ORDER_SEQUENCE",
              message: `Invalid lesson order sequence in unit "${unit.id}". Expected order ${expectedOrder} but found ${lesson.order} at lesson "${lesson.id}".`,
            });
          }
        }
      }
    }
  }
}

function validateDependencyDepth(
  lessonsById: Map<LessonId, LessonWithContext>,
  errors: ValidationError[],
  maxDepth: number,
): void {
  const memo = new Map<LessonId, number>();

  const getDepth = (lessonId: LessonId, visiting: Set<LessonId>): number => {
    const memoized = memo.get(lessonId);
    if (memoized !== undefined) {
      return memoized;
    }

    if (visiting.has(lessonId)) {
      return 0;
    }

    visiting.add(lessonId);

    const lessonCtx = lessonsById.get(lessonId);
    if (!lessonCtx || lessonCtx.lesson.depends_on.length === 0) {
      visiting.delete(lessonId);
      memo.set(lessonId, 0);
      return 0;
    }

    let maxChildDepth = 0;
    for (const dependencyId of lessonCtx.lesson.depends_on) {
      if (!lessonsById.has(dependencyId)) {
        continue;
      }
      const childDepth = getDepth(dependencyId, visiting);
      if (childDepth > maxChildDepth) {
        maxChildDepth = childDepth;
      }
    }

    visiting.delete(lessonId);
    const depth = maxChildDepth + 1;
    memo.set(lessonId, depth);
    return depth;
  };

  for (const lessonId of lessonsById.keys()) {
    const depth = getDepth(lessonId, new Set<LessonId>());
    if (depth > maxDepth) {
      errors.push({
        code: "EXCESSIVE_DEPENDENCY_DEPTH",
        message: `Lesson "${lessonId}" has dependency depth ${depth}, which exceeds the maximum allowed depth of ${maxDepth}.`,
      });
    }
  }
}
