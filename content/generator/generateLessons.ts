import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { LessonSkeleton } from "../types/lessonSkeleton";
import {
  buildExamplesPrompt,
  buildExercisesPrompt,
  generateExplanation,
} from "./generators";
import { askOllama } from "./ollamaClient";
import { validateGeneratedContent } from "./validator";

type GeneratedExercise = {
  type: "fill_in_blank" | "short_answer" | "multiple_choice";
  question: string;
  answer: string;
};

interface GeneratedLessonFile {
  lesson_id: string;
  language: string;
  explanation: string;
  examples: string[];
  exercises: GeneratedExercise[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function cleanJsonResponse(raw: string): string {
  return raw
    .split("\n")
    .filter((line) => !line.startsWith("```"))
    .join("\n")
    .trim();
}

function parseExamplesResponse(raw: string): string[] {
  const cleaned = cleanJsonResponse(raw);
  const parsed = JSON.parse(cleaned) as unknown;
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === "string")) {
    throw new Error("Examples response is not a valid string array.");
  }
  return parsed;
}

function parseExercisesResponse(raw: string): GeneratedExercise[] {
  const cleaned = cleanJsonResponse(raw);
  const parsed = JSON.parse(cleaned) as unknown;
  const validTypes = new Set(["fill_in_blank", "short_answer", "multiple_choice"]);

  if (!Array.isArray(parsed)) {
    throw new Error("Exercises response is not a valid array.");
  }

  return parsed.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("Exercise item must be an object.");
    }

    const record = item as Record<string, unknown>;
    if (
      typeof record.type !== "string" ||
      !validTypes.has(record.type) ||
      typeof record.question !== "string" ||
      typeof record.answer !== "string"
    ) {
      throw new Error("Exercise item has invalid fields.");
    }

    return {
      type: record.type as GeneratedExercise["type"],
      question: record.question,
      answer: record.answer,
    };
  });
}

async function readLessonsFile(filePath: string): Promise<LessonSkeleton[]> {
  const raw = await readFile(filePath, "utf-8");
  return JSON.parse(raw) as LessonSkeleton[];
}

async function saveGeneratedLesson(
  outputDir: string,
  generatedLesson: GeneratedLessonFile,
): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, `${generatedLesson.lesson_id}.json`);
  await writeFile(outputPath, JSON.stringify(generatedLesson, null, 2), "utf-8");
}

async function processLanguageFile(lessonsFileName: string): Promise<void> {
  const rootDir = process.cwd();
  const lessonsDir = path.join(rootDir, "lessons");
  const inputPath = path.join(lessonsDir, lessonsFileName);
  const language = path.parse(lessonsFileName).name;
  const outputDir = path.join(rootDir, "generated", language);

  const lessons = await readLessonsFile(inputPath);
  let successCount = 0;
  let failureCount = 0;

  for (const lesson of lessons) {
    const explanationPrompt = generateExplanation(lesson);
    const examplesPrompt = buildExamplesPrompt(lesson);
    const exercisesPrompt = buildExercisesPrompt(lesson);

    let explanation = "";
    let examples: string[] = [];
    let exercises: GeneratedExercise[] = [];

    try {
      explanation = await askOllama(explanationPrompt);
      const examplesRaw = await askOllama(examplesPrompt);
      const exercisesRaw = await askOllama(exercisesPrompt);

      try {
        examples = parseExamplesResponse(examplesRaw);
        exercises = parseExercisesResponse(exercisesRaw);
      } catch {
        failureCount += 1;
        console.warn(
          `Skipping ${lesson.lesson_id} (${language}) due to JSON parse failure. Raw examples response: ${examplesRaw}`,
        );
        console.warn(
          `Skipping ${lesson.lesson_id} (${language}) due to JSON parse failure. Raw exercises response: ${exercisesRaw}`,
        );
        await sleep(300);
        continue;
      }
    } catch (error) {
      failureCount += 1;
      console.error(`Failed ${lesson.lesson_id} (${language}): ${String(error)}`);
      await sleep(300);
      continue;
    }

    const validation = validateGeneratedContent({
      explanation,
      examples,
      exercises,
    });

    if (!validation.valid) {
      failureCount += 1;
      console.error(
        `Skipped ${lesson.lesson_id} (${language}): ${validation.errors.join(" | ")}`,
      );
      await sleep(300);
      continue;
    }

    const generatedLesson: GeneratedLessonFile = {
      lesson_id: lesson.lesson_id,
      language: lesson.language,
      explanation,
      examples,
      exercises,
    };

    await saveGeneratedLesson(outputDir, generatedLesson);
    successCount += 1;
    await sleep(300);
  }

  console.log(`Language ${language}: success=${successCount}, failure=${failureCount}`);
}

async function generateLessons(): Promise<void> {
  const rootDir = process.cwd();
  const lessonsDir = path.join(rootDir, "lessons");
  const entries = await readdir(lessonsDir, { withFileTypes: true });
  const lessonFiles = entries
    .filter((entry) => entry.isFile() && path.extname(entry.name) === ".json")
    .map((entry) => entry.name);

  for (const lessonFile of lessonFiles) {
    await processLanguageFile(lessonFile);
  }
}

void generateLessons();
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateExplanation, type GeneratedExercise } from "./generators";
import type { LessonSkeleton } from "../types/lessonSkeleton";
import { validateGeneratedContent } from "./validator";

const ANTHROPIC_MODEL = "claude-sonnet-4-20250514";
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const MAX_RETRIES = 2;

interface AnthropicTextBlock {
  type: "text";
  text: string;
}

interface AnthropicMessagesResponse {
  content?: AnthropicTextBlock[];
}

interface GeneratedLessonFile {
  lesson_id: string;
  language: string;
  explanation: string;
  examples: string[];
  exercises: GeneratedExercise[];
}

function generateExamplesPrompt(lesson: LessonSkeleton): string {
  return [
    "Role:",
    "You are a language tutor generating beginner-friendly examples.",
    "",
    "Task:",
    `For the lesson "${lesson.title}", produce exactly 3 example sentences.`,
    "",
    "Context:",
    `Language: ${lesson.language}`,
    `Difficulty: ${lesson.difficulty}`,
    `Concepts: ${lesson.concepts.join(", ")}`,
    `Objectives: ${lesson.learning_objectives.join("; ")}`,
    "",
    "Constraints:",
    "- Return exactly 3 strings.",
    "- Keep examples short, natural, and beginner-friendly.",
    "- Do not include explanations or notes.",
    "",
    "Output format:",
    'A strict JSON array of 3 strings only, like ["...", "...", "..."]',
  ].join("\n");
}

function generateExercisesPrompt(lesson: LessonSkeleton): string {
  return [
    "Role:",
    "You are a language tutor creating practice exercises for beginners.",
    "",
    "Task:",
    `For the lesson "${lesson.title}", produce exactly 3 exercises.`,
    "",
    "Context:",
    `Language: ${lesson.language}`,
    `Difficulty: ${lesson.difficulty}`,
    `Concepts: ${lesson.concepts.join(", ")}`,
    `Objectives: ${lesson.learning_objectives.join("; ")}`,
    "",
    "Constraints:",
    "- Return exactly 3 objects.",
    "- Each object must have fields: type, question, answer.",
    "- type must be one of: fill_in_blank, short_answer, multiple_choice.",
    "- Keep questions clear and suitable for beginner practice.",
    "- Do not include any extra keys.",
    "",
    "Output format:",
    'A strict JSON array of 3 objects only, like [{"type":"fill_in_blank","question":"...","answer":"..."}]',
  ].join("\n");
}

function extractResponseText(responseBody: AnthropicMessagesResponse): string {
  const text = responseBody.content?.find((block) => block.type === "text")?.text;
  if (!text || text.trim().length === 0) {
    throw new Error("Anthropic response did not include a text block.");
  }
  return text.trim();
}

function stripCodeFence(value: string): string {
  const trimmed = value.trim();
  if (!trimmed.startsWith("```")) {
    return trimmed;
  }

  const withoutOpen = trimmed.replace(/^```(?:json)?\s*/i, "");
  return withoutOpen.replace(/\s*```$/, "").trim();
}

function parseExamples(text: string): string[] {
  const parsed = JSON.parse(stripCodeFence(text)) as unknown;
  if (!Array.isArray(parsed) || parsed.length !== 3) {
    throw new Error("Examples response must be a JSON array with exactly 3 items.");
  }
  if (!parsed.every((item) => typeof item === "string" && item.trim().length > 0)) {
    throw new Error("Examples response must contain non-empty strings.");
  }
  return parsed.map((item) => item.trim());
}

function parseExercises(text: string): GeneratedExercise[] {
  const parsed = JSON.parse(stripCodeFence(text)) as unknown;
  const validTypes = new Set(["fill_in_blank", "short_answer", "multiple_choice"]);

  if (!Array.isArray(parsed) || parsed.length !== 3) {
    throw new Error("Exercises response must be a JSON array with exactly 3 items.");
  }

  const exercises: GeneratedExercise[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") {
      throw new Error("Each exercise must be an object.");
    }

    const record = item as Record<string, unknown>;
    const { type, question, answer } = record;

    if (
      typeof type !== "string" ||
      !validTypes.has(type) ||
      typeof question !== "string" ||
      question.trim().length === 0 ||
      typeof answer !== "string" ||
      answer.trim().length === 0
    ) {
      throw new Error("Each exercise must include valid type, question, and answer.");
    }

    exercises.push({
      type,
      question: question.trim(),
      answer: answer.trim(),
    });
  }

  return exercises;
}

async function callAnthropicWithRetry(prompt: string, apiKey: string): Promise<string> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const response = await fetch(ANTHROPIC_API_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: ANTHROPIC_MODEL,
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Anthropic API error ${response.status}: ${errorBody}`);
      }

      const parsed = (await response.json()) as AnthropicMessagesResponse;
      return extractResponseText(parsed);
    } catch (error) {
      lastError = error;
      if (attempt < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }
  }

  throw new Error(`Anthropic call failed after ${MAX_RETRIES + 1} attempts: ${String(lastError)}`);
}

async function readLessonsFile(filePath: string): Promise<LessonSkeleton[]> {
  const raw = await readFile(filePath, "utf-8");
  return JSON.parse(raw) as LessonSkeleton[];
}

async function saveGeneratedLesson(
  outputDir: string,
  generatedLesson: GeneratedLessonFile,
): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, `${generatedLesson.lesson_id}.json`);
  await writeFile(outputPath, JSON.stringify(generatedLesson, null, 2), "utf-8");
}

async function processLanguageFile(lessonsFileName: string, apiKey: string): Promise<void> {
  const rootDir = process.cwd();
  const lessonsDir = path.join(rootDir, "lessons");
  const inputPath = path.join(lessonsDir, lessonsFileName);
  const language = path.parse(lessonsFileName).name;
  const outputDir = path.join(rootDir, "generated", language);

  const lessons = await readLessonsFile(inputPath);
  let successCount = 0;
  let failureCount = 0;

  for (const lesson of lessons) {
    try {
      const explanationPrompt = generateExplanation(lesson);
      const examplesPrompt = generateExamplesPrompt(lesson);
      const exercisesPrompt = generateExercisesPrompt(lesson);

      const explanation = await callAnthropicWithRetry(explanationPrompt, apiKey);
      const examplesRaw = await callAnthropicWithRetry(examplesPrompt, apiKey);
      const exercisesRaw = await callAnthropicWithRetry(exercisesPrompt, apiKey);

      const examples = parseExamples(examplesRaw);
      const exercises = parseExercises(exercisesRaw);

      const validation = validateGeneratedContent({
        explanation,
        examples,
        exercises,
      });

      if (!validation.valid) {
        failureCount += 1;
        console.error(
          `Skipped ${lesson.lesson_id} (${language}): ${validation.errors.join(" | ")}`,
        );
        continue;
      }

      const generatedLesson: GeneratedLessonFile = {
        lesson_id: lesson.lesson_id,
        language: lesson.language,
        explanation,
        examples,
        exercises,
      };

      await saveGeneratedLesson(outputDir, generatedLesson);
      successCount += 1;
    } catch (error) {
      failureCount += 1;
      console.error(`Failed ${lesson.lesson_id} (${language}): ${String(error)}`);
    }
  }

  console.log(`Language ${language}: success=${successCount}, failure=${failureCount}`);
}

async function generateLessons(): Promise<void> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey.trim().length === 0) {
    throw new Error("Missing ANTHROPIC_API_KEY environment variable.");
  }

  const rootDir = process.cwd();
  const lessonsDir = path.join(rootDir, "lessons");
  const entries = await readdir(lessonsDir, { withFileTypes: true });
  const lessonFiles = entries
    .filter((entry) => entry.isFile() && path.extname(entry.name) === ".json")
    .map((entry) => entry.name);

  for (const lessonFile of lessonFiles) {
    await processLanguageFile(lessonFile, apiKey);
  }
}

void generateLessons();
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { LessonSkeleton } from "../types/lessonSkeleton";
import {
  generateExplanation,
  generateExamples,
  generateExercises,
} from "./generators";
import { validateGeneratedContent } from "./validator";

interface GeneratedLessonFile {
  lesson_id: string;
  language: string;
  explanation: string;
  examples: string[];
  exercises: ReturnType<typeof generateExercises>;
}

async function readLessonsFile(filePath: string): Promise<LessonSkeleton[]> {
  const raw = await readFile(filePath, "utf-8");
  return JSON.parse(raw) as LessonSkeleton[];
}

async function saveGeneratedLesson(
  outputDir: string,
  generatedLesson: GeneratedLessonFile,
): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, `${generatedLesson.lesson_id}.json`);
  await writeFile(outputPath, JSON.stringify(generatedLesson, null, 2), "utf-8");
}

async function processLanguageFile(lessonsFileName: string): Promise<void> {
  const rootDir = process.cwd();
  const lessonsDir = path.join(rootDir, "lessons");
  const inputPath = path.join(lessonsDir, lessonsFileName);
  const language = path.parse(lessonsFileName).name;
  const outputDir = path.join(rootDir, "generated", language);

  const lessons = await readLessonsFile(inputPath);
  let successCount = 0;
  let failureCount = 0;

  for (const lesson of lessons) {
    const explanation = generateExplanation(lesson);
    const examples = generateExamples(lesson);
    const exercises = generateExercises(lesson);

    const validation = validateGeneratedContent({
      explanation,
      examples,
      exercises,
    });

    if (!validation.valid) {
      failureCount += 1;
      console.error(
        `Skipped ${lesson.lesson_id} (${language}): ${validation.errors.join(" | ")}`,
      );
      continue;
    }

    const generatedLesson: GeneratedLessonFile = {
      lesson_id: lesson.lesson_id,
      language: lesson.language,
      explanation,
      examples,
      exercises,
    };

    await saveGeneratedLesson(outputDir, generatedLesson);
    successCount += 1;
  }

  console.log(`Language ${language}: success=${successCount}, failure=${failureCount}`);
}

async function generateLessons(): Promise<void> {
  const rootDir = process.cwd();
  const lessonsDir = path.join(rootDir, "lessons");
  const entries = await readdir(lessonsDir, { withFileTypes: true });
  const lessonFiles = entries
    .filter((entry) => entry.isFile() && path.extname(entry.name) === ".json")
    .map((entry) => entry.name);

  for (const lessonFile of lessonFiles) {
    await processLanguageFile(lessonFile);
  }
}

void generateLessons();
