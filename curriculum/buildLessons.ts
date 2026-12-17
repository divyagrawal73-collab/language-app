import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { flattenLessons } from "./utils/flattenLessons";
import { applyLanguage } from "./utils/applyLanguage";
import type { LanguageConfig } from "./utils/applyLanguage";
import { validateCurriculum } from "./schema/validateCurriculum";
import type { Curriculum } from "./schema/curriculum.types";

interface LanguagesIndex {
  languages: Record<string, LanguageConfig>;
}

async function loadJsonFile<T>(filePath: string): Promise<T> {
  const raw = await readFile(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

async function buildLessons(): Promise<void> {
  const rootDir = process.cwd();
  const curriculumPath = path.join(rootDir, "curriculum", "templates", "a1.template.json");
  const languagesPath = path.join(rootDir, "curriculum", "languages", "index.json");
  const outputDir = path.join(rootDir, "lessons");

  const curriculum = await loadJsonFile<Curriculum>(curriculumPath);
  const validation = validateCurriculum(curriculum);

  if (!validation.valid) {
    console.error("Curriculum invalid:");
    for (const error of validation.errors) {
      console.error(`- [${error.code}] ${error.message}`);
    }
    process.exit(1);
  }

  console.log("Curriculum valid ✅");

  const flattenedLessons = flattenLessons(curriculum);
  const languageIndex = await loadJsonFile<LanguagesIndex>(languagesPath);
  await mkdir(outputDir, { recursive: true });

  for (const [languageCode, languageConfig] of Object.entries(languageIndex.languages)) {
    console.log(`Processing language: ${languageCode}`);

    const lessonSkeletons = applyLanguage(
      flattenedLessons,
      languageConfig,
      languageCode,
    );

    const outputPath = path.join(outputDir, `${languageCode}.json`);
    await writeFile(outputPath, JSON.stringify(lessonSkeletons, null, 2), "utf-8");
    console.log(`Saved: /lessons/${languageCode}.json`);
  }
}

void buildLessons();
