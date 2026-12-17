import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { GeneratedLesson, LessonMeta } from "../types/lesson";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFilePath);

const lessonsRoot = path.resolve(currentDir, "../../lessons");
const generatedRoot = path.resolve(currentDir, "../../generated");

export async function getAllLessonMeta(lang: string): Promise<LessonMeta[]> {
  const filePath = path.join(lessonsRoot, `${lang}.json`);

  try {
    const raw = await readFile(filePath, "utf-8");
    return JSON.parse(raw) as LessonMeta[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

export async function getLessonById(
  lang: string,
  lessonId: string,
): Promise<GeneratedLesson | null> {
  const filePath = path.join(generatedRoot, lang, `${lessonId}.json`);

  try {
    const raw = await readFile(filePath, "utf-8");
    return JSON.parse(raw) as GeneratedLesson;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}
