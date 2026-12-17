import type { Curriculum, Lesson } from "../schema/curriculum.types";

export function flattenLessons(curriculum: Curriculum): Lesson[] {
  const lessons: Lesson[] = [];

  for (const level of curriculum.levels) {
    for (const module of level.modules) {
      for (const unit of module.units) {
        for (const lesson of unit.lessons) {
          lessons.push(lesson);
        }
      }
    }
  }

  return lessons;
}
