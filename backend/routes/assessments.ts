
import type { GoogleGenAI } from "@google/genai";
import { Request, RequestHandler, Response, Router } from "express";

type AssessmentDependencies = {
  ai: GoogleGenAI;
  model: string;
  rateLimit: RequestHandler;
  authenticateSupabaseToken: RequestHandler;
};

type QuestionType =
  | "mcq"
  | "short_answer"
  | "code"
  | "scenario";

type Difficulty = "easy" | "medium" | "hard";

function parseAIJson<T>(value: string | undefined): T {
  if (!value) {
    throw new Error("Gemini returned an empty response.");
  }

  const cleaned = value
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start < 0 || end <= start) {
    throw new Error("Gemini returned invalid JSON.");
  }

  return JSON.parse(cleaned.slice(start, end + 1)) as T;
}

function cleanString(value: unknown, maxLength: number): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function validDifficulty(value: unknown): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

export function createAssessmentRouter({
  ai,
  model,
  rateLimit,
  authenticateSupabaseToken,
}: AssessmentDependencies) {
  const router = Router();

  // --------------------------------------------------
  // Generate an AI quiz or assignment
  // --------------------------------------------------
  router.post(
    "/generate",
    rateLimit,
    authenticateSupabaseToken,
    async (req: Request, res: Response) => {
      try {
        const body = req.body ?? {};

        const kind = body.kind === "assignment"
          ? "assignment"
          : body.kind === "quiz"
            ? "quiz"
            : null;

        const course = cleanString(body.course, 100);
        const topic = cleanString(body.topic, 150);
        const topicContent = cleanString(body.topicContent, 12000);
        const count = Number(body.count);
        const difficulty = body.difficulty === "Adaptive"
          ? "Adaptive"
          : body.difficulty;

        const allowedTypes: QuestionType[] = [
          "mcq",
          "short_answer",
          "code",
          "scenario",
        ];

        const requestedTypes = Array.isArray(body.types)
          ? body.types.filter((item: unknown): item is QuestionType =>
              allowedTypes.includes(item as QuestionType)
            )
          : [];

        if (!kind || !course || !topic) {
          return res.status(400).json({
            error: "Assessment type, course and topic are required.",
          });
        }

        if (!Number.isInteger(count) || count < 1 || count > 50) {
          return res.status(400).json({
            error: "Choose between 1 and 50 questions or tasks.",
          });
        }

        if (!requestedTypes.length) {
          return res.status(400).json({
            error: "Select at least one supported question type.",
          });
        }

        if (
          difficulty !== "Adaptive" &&
          !validDifficulty(difficulty)
        ) {
          return res.status(400).json({
            error: "Choose Easy, Medium, Hard or Adaptive difficulty.",
          });
        }

        const typeInstructions = requestedTypes.join(", ");

        const prompt = kind === "quiz"
          ? `
You are an expert educational assessment designer.

Create exactly ${count} original quiz questions.

COURSE: ${course}
TOPIC: ${topic}
STUDY MATERIAL:
${topicContent || "Use established, accurate knowledge of the topic."}

ALLOWED QUESTION TYPES: ${typeInstructions}
DIFFICULTY: ${difficulty}

For Adaptive difficulty, create a balanced progression of easy,
medium and hard questions. Assign a difficulty to every question.
The mobile app will select the next difficulty using the student's
recent performance.

Return ONLY valid JSON in this exact structure:
{
  "title": "Short assessment title",
  "instructions": "Student instructions",
  "questions": [
    {
      "id": "q1",
      "type": "mcq",
      "prompt": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "referenceAnswer": "",
      "explanation": "Why the answer is correct",
      "rubric": "",
      "difficulty": "easy",
      "points": 1
    }
  ]
}

Rules:
- EVERY non-MCQ question MUST contain a non-empty referenceAnswer.
- EVERY non-MCQ question MUST contain a non-empty rubric.
- Never omit either field.
- The referenceAnswer must contain a meaningful expected answer or solution.
- The rubric must contain specific marking criteria.
- Do not use empty strings for these fields.
- Return the exact JSON property names referenceAnswer and rubric.
- Return exactly ${count} questions.
- Use only the allowed types.
- MCQ must have exactly four options and correctAnswer must be
  an integer from 0 to 3.
- Short answer, code and scenario questions must have a detailed
  referenceAnswer and a marking rubric.
- Do not put answers in the prompt or options.
- Use accurate, unambiguous questions.
- Give each question a unique id.
- Use easy, medium or hard for each difficulty.
- Keep code questions runnable and specify the language.
- Give each question positive integer points.
- Return JSON only.
`
          : `
You are an expert academic assignment designer.

Create exactly ${count} assignment tasks.

COURSE: ${course}
TOPIC: ${topic}
STUDY MATERIAL:
${topicContent || "Use established, accurate knowledge of the topic."}

TASK TYPES: ${typeInstructions}
DIFFICULTY: ${difficulty}

For Adaptive difficulty, create a balanced progression of easy,
medium and hard tasks.

Return ONLY valid JSON in this exact structure:
{
  "title": "Assignment title",
  "instructions": "Overall student instructions",
  "totalMarks": 100,
  "tasks": [
    {
      "id": "task1",
      "type": "short_answer",
      "prompt": "Complete task description",
      "referenceAnswer": "Expected answer or solution outline",
      "rubric": "Specific marking criteria",
      "difficulty": "easy",
      "points": 10
    }
  ]
}

Rules:
- EVERY non-MCQ question MUST contain a non-empty referenceAnswer.
- EVERY non-MCQ question MUST contain a non-empty rubric.
- Never omit either field.
- The referenceAnswer must contain a meaningful expected answer or solution.
- The rubric must contain specific marking criteria.
- Do not use empty strings for these fields.
- Return the exact JSON property names referenceAnswer and rubric.
- Return exactly ${count} tasks.
- Use only the allowed types.
- Code tasks must specify the programming language and requirements.
- Scenario tasks must include enough context to solve them.
- Include a useful reference answer and marking rubric.
- Give each task a unique id and positive integer points.
- Use easy, medium or hard for each difficulty.
- Make the totalMarks equal the sum of task points.
- Return JSON only.
`;

        const response = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: { maxOutputTokens: 7000 },
        });

        const generated = parseAIJson<Record<string, unknown>>(
          response.text
        );

        const title = cleanString(generated.title, 160);
        const instructions = cleanString(generated.instructions, 3000);
        const items = kind === "quiz"
          ? generated.questions
          : generated.tasks;

        if (
          !title ||
          !Array.isArray(items) ||
          items.length !== count
        ) {
          return res.status(502).json({
            error: "AI returned an incomplete assessment. Please try again.",
          });
        }

        const validatedItems = items.map((item: any, index: number) => {
          const type = requestedTypes.includes(item.type)
            ? item.type
            : null;

          const itemDifficulty = validDifficulty(item.difficulty)
            ? item.difficulty
            : null;

          const promptText = cleanString(item.prompt, 5000);
          const points = Number(item.points);

          if (
            !type ||
            !itemDifficulty ||
            !promptText ||
            !Number.isInteger(points) ||
            points < 1 ||
            points > 100
          ) {
            throw new Error(`AI returned an invalid item at position ${index + 1}.`);
          }

        
           const common = {
           id: cleanString(item.id, 64) || `item${index + 1}`,
  type,
  prompt: promptText,
  difficulty: itemDifficulty,
  points,

  rubric: cleanString(
    item.rubric ??
      item.markingRubric ??
      item.evaluationCriteria,
    3000
  ),

  referenceAnswer: cleanString(
    item.referenceAnswer ??
      item.answerGuide ??
      item.sampleAnswer ??
      item.solution ??
      item.modelAnswer,
    5000
  ),
};

          if (kind === "quiz" && type === "mcq") {
            if (
              !Array.isArray(item.options) ||
              item.options.length !== 4 ||
              !Number.isInteger(item.correctAnswer) ||
              item.correctAnswer < 0 ||
              item.correctAnswer > 3
            ) {
              throw new Error("AI returned an invalid MCQ.");
            }

            return {
              ...common,
              options: item.options.map((option: unknown) =>
                cleanString(option, 500)
              ),
              correctAnswer: item.correctAnswer,
              explanation: cleanString(item.explanation, 2000),
            };
          }

          if (!common.referenceAnswer || !common.rubric) {
            throw new Error("AI omitted an answer guide or marking rubric.");
          }

          return {
            ...common,
            options: [],
            correctAnswer: null,
            explanation: cleanString(item.explanation, 2000),
          };
        });

        const totalMarks = validatedItems.reduce(
          (sum: number, item: any) => sum + item.points,
          0
        );

        return res.json({
          success: true,
          assessment: {
            kind,
            title,
            instructions,
            course,
            topic,
            difficulty,
            count,
            totalMarks,
            items: validatedItems,
            generatedAt: new Date().toISOString(),
          },
        });
      } catch (error) {
        console.error("Assessment generation failed:", error);

        return res.status(502).json({
          error: error instanceof Error
            ? error.message
            : "Unable to generate this assessment. Please try again.",
        });
      }
    }
  );

  // --------------------------------------------------
  // AI marking for written, code and scenario answers
  // --------------------------------------------------
  router.post(
    "/grade",
    rateLimit,
    authenticateSupabaseToken,
    async (req: Request, res: Response) => {
      try {
        const body = req.body ?? {};

        const course = cleanString(body.course, 100);
        const topic = cleanString(body.topic, 150);
        const question = cleanString(body.question, 5000);
        const studentAnswer = cleanString(body.studentAnswer, 12000);
        const referenceAnswer = cleanString(body.referenceAnswer, 5000);
        const rubric = cleanString(body.rubric, 3000);
        const points = Number(body.points);

        if (
          !course ||
          !topic ||
          !question ||
          !studentAnswer ||
          !referenceAnswer ||
          !rubric ||
          !Number.isFinite(points) ||
          points < 1 ||
          points > 100
        ) {
          return res.status(400).json({
            error: "The question, answer, rubric and marks are required.",
          });
        }

        const prompt = `
You are a fair academic evaluator.

COURSE: ${course}
TOPIC: ${topic}
QUESTION:
${question}

STUDENT SUBMISSION:
${studentAnswer}

REFERENCE ANSWER:
${referenceAnswer}

MARKING RUBRIC:
${rubric}

MAXIMUM MARKS: ${points}

Evaluate the student's actual work. Accept equivalent correct answers.
For code, assess correctness, logic, readability and the stated requirements.
Do not award marks for claims unsupported by the submission.

Return ONLY valid JSON:
{
  "score": 0,
  "maxScore": ${points},
  "feedback": "Clear explanation of the result",
  "strengths": ["A strength"],
  "improvements": ["An improvement"],
  "correctedAnswer": "A concise model answer or corrected code"
}

Rules:
- score must be between 0 and ${points}.
- maxScore must be ${points}.
- Be fair and specific.
- Do not invent errors that are not present.
- Return JSON only.
`;

        const response = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: { maxOutputTokens: 2500 },
        });

        const result = parseAIJson<Record<string, unknown>>(response.text);
        const score = Number(result.score);

        if (
          !Number.isFinite(score) ||
          score < 0 ||
          score > points
        ) {
          return res.status(502).json({
            error: "AI returned an invalid marking result.",
          });
        }

        return res.json({
          success: true,
          result: {
            score,
            maxScore: points,
            feedback: cleanString(result.feedback, 4000),
            strengths: Array.isArray(result.strengths)
              ? result.strengths.map((v) => cleanString(v, 500)).slice(0, 8)
              : [],
            improvements: Array.isArray(result.improvements)
              ? result.improvements.map((v) => cleanString(v, 500)).slice(0, 8)
              : [],
            correctedAnswer: cleanString(result.correctedAnswer, 6000),
          },
        });
      } catch (error) {
        console.error("Assignment grading failed:", error);

        return res.status(502).json({
          error: "Unable to evaluate this answer right now. Please try again.",
        });
      }
    }
  );


  // --------------------------------------------------
  // Generate personalized AI study recommendations
  // --------------------------------------------------
  router.post(
    "/recommendations",
    rateLimit,
    authenticateSupabaseToken,
    async (req: Request, res: Response) => {
      try {
        const body = req.body ?? {};
        const overall = body.overall ?? {};

        const stats = {
          totalTopics: Math.max(0, Number(overall.totalTopics) || 0),
          completedTopics: Math.max(0, Number(overall.completedTopics) || 0),
          completionPercentage: Math.min(
            100,
            Math.max(0, Number(overall.completionPercentage) || 0)
          ),
          quizzesTaken: Math.max(0, Number(overall.quizzesTaken) || 0),
          questionsAnswered: Math.max(0, Number(overall.questionsAnswered) || 0),
          averageScore: Math.min(
            100,
            Math.max(0, Number(overall.averageScore) || 0)
          ),
          currentStreak: Math.max(0, Number(overall.currentStreak) || 0),
        };

        const topics = Array.isArray(body.topics)
          ? body.topics.slice(0, 100).map((item: any) => ({
              course: cleanString(item.course, 100),
              topic: cleanString(item.topic, 150),
              completed: Boolean(item.completed),
              attempts: Math.max(0, Number(item.attempts) || 0),
              mastery: Math.min(
                100,
                Math.max(0, Number(item.mastery) || 0)
              ),
            }))
          : [];

        const assessmentResults = Array.isArray(body.assessmentResults)
          ? body.assessmentResults.slice(0, 50).map((item: any) => ({
              kind: cleanString(item.kind, 30),
              course: cleanString(item.course, 100),
              topic: cleanString(item.topic, 150),
              status: cleanString(item.status, 50),
              score: Number.isFinite(Number(item.score))
                ? Number(item.score)
                : 0,
              maxScore: Number.isFinite(Number(item.maxScore))
                ? Number(item.maxScore)
                : 0,
              feedback: cleanString(item.feedback, 1000),
            }))
          : [];

        const prompt = `
You are an expert AI academic mentor and personalized learning coach.

Analyze the student's actual learning performance and create
a practical personalized study recommendation.

STUDENT LEARNING STATISTICS:
${JSON.stringify(stats, null, 2)}

TOPIC PERFORMANCE:
${JSON.stringify(topics, null, 2)}

RECENT ASSESSMENT RESULTS:
${JSON.stringify(assessmentResults, null, 2)}

Return ONLY valid JSON using this exact structure:

{
  "overview": "A concise analysis of the student's current learning progress.",
  "strengths": [
    "A demonstrated strength based on the supplied data."
  ],
  "priorityTopics": [
    {
      "course": "Course name",
      "topic": "Topic name",
      "reason": "Why the student should focus on this topic.",
      "action": "A specific action to improve.",
      "priority": "high"
    }
  ],
  "recommendedLessons": [
    {
      "course": "Course name",
      "topic": "Lesson or topic name",
      "reason": "Why this lesson is recommended."
    }
  ],
  "studyPlan": [
    {
      "day": "Day 1",
      "focus": "Study focus",
      "duration": "30 minutes",
      "tasks": ["Specific learning task"]
    }
  ],
  "practiceActivities": [
    {
      "title": "Activity title",
      "description": "What the student should do.",
      "type": "Practice"
    }
  ],
  "encouragement": "A motivating and realistic message."
}

RULES:
- Base recommendations on the supplied student data.
- Prioritize incomplete topics and topics with low mastery.
- Consider assessment scores and feedback.
- Do not invent courses or topics that are not in the supplied data.
- If there is insufficient data, clearly explain that and recommend
  a reasonable way to begin.
- Give practical and achievable recommendations.
- Provide a study plan for the next seven days.
- Keep the response useful and concise.
- Return JSON only.
`;

        const response = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: { maxOutputTokens: 5000 },
        });

        const recommendations = parseAIJson<Record<string, unknown>>(
          response.text
        );

        if (
          !recommendations ||
          typeof recommendations.overview !== "string"
        ) {
          return res.status(502).json({
            error: "AI returned incomplete study recommendations.",
          });
        }

        return res.json({
          success: true,
          recommendations,
          generatedAt: new Date().toISOString(),
        });
      } catch (error) {
        console.error("Study recommendations generation failed:", error);

        return res.status(502).json({
          error: error instanceof Error
            ? error.message
            : "Unable to generate study recommendations right now.",
        });
      }
    }
  );

  return router;
}

