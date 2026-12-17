export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type ModuleType = "core" | "practice" | "mixed";
export type LessonType = "grammar" | "vocabulary" | "speaking";
export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type CurriculumId = string;
export type LevelId = string;
export type ModuleId = string;
export type UnitId = string;
export type LessonId = string;

export interface Lesson {
  id: LessonId;
  slug: string;
  order: number;
  title: string;
  description?: string;
  type: LessonType;
  difficulty: Difficulty;
  learning_objectives: string[];
  concepts: string[];
  depends_on: LessonId[];
  tags?: string[];
  estimated_time?: number;
}

export interface Unit {
  id: UnitId;
  slug: string;
  order: number;
  title: string;
  description?: string;
  lessons: Lesson[];
}

export interface Module {
  id: ModuleId;
  slug: string;
  order: number;
  type: ModuleType;
  units: Unit[];
}

export interface Level {
  id: LevelId;
  order: number;
  code: CEFRLevel;
  modules: Module[];
}

export interface Curriculum {
  id: CurriculumId;
  version: number;
  levels: Level[];
}
