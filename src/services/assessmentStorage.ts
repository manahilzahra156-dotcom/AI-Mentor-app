
import { database } from "./database";

export type AssessmentKind = "quiz" | "assignment";

export type SavedAssessment = {
  id: string;
  kind: AssessmentKind;
  title: string;
  course: string;
  topic: string;
  difficulty: string;
  question_count: number;
  assessment_json: string;
  created_at: string;
  updated_at: string;
};

export type AssessmentSubmission = {
  id: number;
  assessment_id: string;
  answers_json: string;
  results_json: string | null;
  status: "in_progress" | "pending" | "graded";
  score: number | null;
  max_score: number | null;
  submitted_at: string | null;
  updated_at: string;
};

export type SaveAssessmentInput = {
  id: string;
  kind: AssessmentKind;
  title: string;
  course: string;
  topic: string;
  difficulty?: string;
  questionCount: number;
  assessment: Record<string, unknown>;
};

export async function saveAssessment(
  input: SaveAssessmentInput
): Promise<void> {
  if (!input.id.trim() || !input.title.trim()) {
    throw new Error("Assessment ID and title are required.");
  }

  if (!["quiz", "assignment"].includes(input.kind)) {
    throw new Error("Invalid assessment type.");
  }

  await database.runAsync(
    `INSERT INTO assessments (
      id, kind, title, course, topic, difficulty,
      question_count, assessment_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      course = excluded.course,
      topic = excluded.topic,
      difficulty = excluded.difficulty,
      question_count = excluded.question_count,
      assessment_json = excluded.assessment_json,
      updated_at = CURRENT_TIMESTAMP`,
    input.id,
    input.kind,
    input.title.trim(),
    input.course.trim(),
    input.topic.trim(),
    input.difficulty ?? "adaptive",
    input.questionCount,
    JSON.stringify(input.assessment)
  );
}

export async function getSavedAssessments(
  kind?: AssessmentKind
): Promise<SavedAssessment[]> {
  if (kind) {
    return database.getAllAsync<SavedAssessment>(
      `SELECT * FROM assessments
       WHERE kind = ?
       ORDER BY created_at DESC`,
      kind
    );
  }

  return database.getAllAsync<SavedAssessment>(
    `SELECT * FROM assessments
     ORDER BY created_at DESC`
  );
}

export async function getSavedAssessmentById(
  id: string
): Promise<SavedAssessment | null> {
  const result = await database.getFirstAsync<SavedAssessment>(
    "SELECT * FROM assessments WHERE id = ? LIMIT 1",
    id
  );

  return result ?? null;
}

export function parseAssessment<T = Record<string, unknown>>(
  saved: SavedAssessment
): T {
  try {
    return JSON.parse(saved.assessment_json) as T;
  } catch {
    throw new Error("This saved assessment contains invalid data.");
  }
}

export async function saveAssessmentSubmission(input: {
  id?: number;
  assessmentId: string;
  answers: Record<string, unknown>;
  results?: Record<string, unknown> | null;
  status?: "in_progress" | "pending" | "graded";
  score?: number | null;
  maxScore?: number | null;
  submittedAt?: string | null;
}): Promise<number> {
  const assessment = await getSavedAssessmentById(input.assessmentId);

  if (!assessment) {
    throw new Error("The saved assessment could not be found.");
  }

  const status = input.status ?? "in_progress";

  if (input.id) {
    await database.runAsync(
      `UPDATE assessment_submissions
       SET answers_json = ?,
           results_json = ?,
           status = ?,
           score = ?,
           max_score = ?,
           submitted_at = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND assessment_id = ?`,
      JSON.stringify(input.answers),
      input.results ? JSON.stringify(input.results) : null,
      status,
      input.score ?? null,
      input.maxScore ?? null,
      input.submittedAt ?? null,
      input.id,
      input.assessmentId
    );

    return input.id;
  }

  const result = await database.runAsync(
    `INSERT INTO assessment_submissions (
      assessment_id,
      answers_json,
      results_json,
      status,
      score,
      max_score,
      submitted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    input.assessmentId,
    JSON.stringify(input.answers),
    input.results ? JSON.stringify(input.results) : null,
    status,
    input.score ?? null,
    input.maxScore ?? null,
    input.submittedAt ?? null
  );

  return result.lastInsertRowId;
}

export async function getAssessmentSubmissions(
  assessmentId: string
): Promise<AssessmentSubmission[]> {
  return database.getAllAsync<AssessmentSubmission>(
    `SELECT * FROM assessment_submissions
     WHERE assessment_id = ?
     ORDER BY id DESC`,
    assessmentId
  );
}

export async function deleteAssessment(
  assessmentId: string
): Promise<void> {
  await database.runAsync(
    "DELETE FROM assessments WHERE id = ?",
    assessmentId
  );
}
