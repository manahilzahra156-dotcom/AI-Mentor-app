
import { getSupabaseSession } from "./supabaseAuth";

const BACKEND_URL = "https://aimentor-backend-production.up.railway.app";

export type LessonImprovementAction =
  | "expand"
  | "simplify"
  | "correct"
  | "organize";

async function authenticatedRequest(
  endpoint: string,
  body: Record<string, unknown>
): Promise<string> {
  const session = await getSupabaseSession();

  if (!session?.access_token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  const response = await fetch(`${BACKEND_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.error || "The AI request failed. Please try again."
    );
  }

  if (typeof data.content !== "string" || !data.content.trim()) {
    throw new Error("AI returned empty lesson content.");
  }

  return data.content.trim();
}

export async function generateLesson(
  courseName: string,
  lessonTitle: string
): Promise<string> {
  return authenticatedRequest("/generate-lesson", {
    courseName,
    lessonTitle,
  });
}

export async function improveLesson(
  courseName: string,
  lessonTitle: string,
  content: string,
  action: LessonImprovementAction
): Promise<string> {
  return authenticatedRequest("/improve-lesson", {
    courseName,
    lessonTitle,
    content,
    action,
  });
}
