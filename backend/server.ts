import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./database/database";
import { createAssessmentRouter } from "./routes/assessments";
import { supabaseAuthClient } from "./supabaseClient";


import { GoogleGenAI } from "@google/genai";
import cors from "cors";
import dotenv from "dotenv";
import express, {
  NextFunction,
  Request,
  Response,
} from "express";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");

// Base64 media is larger than the original file.
// 16 MB allows the configured image/audio limits.
app.use(express.json({ limit: "16mb" }));

app.use(
  cors({
    origin: true,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// -------------------------
// Rate limiter
// -------------------------

const rateLimitStore = new Map<
  string,
  { count: number; resetTime: number }
>();

const RATE_LIMIT = 20;
const RATE_WINDOW = 60 * 1000;

function rateLimit(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const ip =
    req.ip || req.socket.remoteAddress || "unknown";

  const now = Date.now();
  const existing = rateLimitStore.get(ip);

  if (!existing || now > existing.resetTime) {
    rateLimitStore.set(ip, {
      count: 1,
      resetTime: now + RATE_WINDOW,
    });

    return next();
  }

  if (existing.count >= RATE_LIMIT) {
    return res.status(429).json({
      error: "Too many requests. Please try again later.",
    });
  }

  existing.count += 1;
  return next();
}

// -------------------------
// Gemini configuration
// -------------------------

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error("ERROR: GEMINI_API_KEY is missing.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

const GEMINI_MODEL = "gemini-3.5-flash-lite";

// -------------------------
// Authentication types
// -------------------------

type AuthRequest = Request & {
  user?: {
    userId: number;
    email: string;
  };
};

type SupabaseAuthRequest = Request & {
  supabaseUser?: {
    id: string;
    email?: string;
  };
};

// -------------------------
// Supabase authentication
// -------------------------

async function authenticateSupabaseToken(
  req: SupabaseAuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Authentication required.",
    });
  }

  const token = authHeader.substring(7).trim();

  if (!token) {
    return res.status(401).json({
      error: "Authentication token is missing.",
    });
  }

  try {
    const {
      data: { user },
      error,
    } = await supabaseAuthClient.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({
        error: "Invalid or expired Supabase token.",
      });
    }

    req.supabaseUser = {
      id: user.id,
      email: user.email,
    };

    return next();
  } catch (error) {
    console.error("Supabase authentication failed:", error);

    return res.status(401).json({
      error: "Unable to authenticate user.",
    });
  }
}
app.use(
  "/assessments",
  createAssessmentRouter({
    ai,
    model: GEMINI_MODEL,
    rateLimit,
    authenticateSupabaseToken,
  })
);

// -------------------------
// Legacy JWT authentication
// -------------------------

function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Authentication required.",
    });
  }

  const token = authHeader.substring(7).trim();
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    return res.status(500).json({
      error: "Server configuration error.",
    });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret) as {
      userId: number;
      email: string;
    };

    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({
      error: "Invalid or expired token.",
    });
  }
}

// -------------------------
// Base64 validation
// -------------------------

function isValidBase64(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length % 4 !== 0
  ) {
    return false;
  }

  const validFormat =
    /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

  if (!validFormat.test(value)) {
    return false;
  }

  try {
    return Buffer.from(value, "base64").length > 0;
  } catch {
    return false;
  }
}

// -------------------------
// Current authenticated user
// -------------------------

app.get(
  "/auth/me",
  authenticateToken,
  (req: AuthRequest, res: Response) => {
    if (!req.user) {
      return res.status(401).json({
        error: "Authentication required.",
      });
    }

    const user = db
      .prepare(
        "SELECT id, email, created_at FROM users WHERE id = ?"
      )
      .get(req.user.userId) as
      | {
          id: number;
          email: string;
          created_at: string;
        }
      | undefined;

    if (!user) {
      return res.status(404).json({
        error: "User not found.",
      });
    }

    return res.json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.created_at,
      },
    });
  }
);

// -------------------------
// Legacy Register endpoint
// -------------------------

app.post(
  "/auth/register",
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {};

      if (
        typeof email !== "string" ||
        typeof password !== "string"
      ) {
        return res.status(400).json({
          error: "Email and password are required.",
        });
      }

      const cleanEmail = email.trim().toLowerCase();

      if (!cleanEmail || cleanEmail.length > 254) {
        return res.status(400).json({
          error: "Please enter a valid email address.",
        });
      }

      if (password.length < 8 || password.length > 72) {
        return res.status(400).json({
          error: "Password must be between 8 and 72 characters.",
        });
      }

      const existingUser = db
        .prepare("SELECT id FROM users WHERE email = ?")
        .get(cleanEmail);

      if (existingUser) {
        return res.status(409).json({
          error: "An account with this email already exists.",
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const result = db
        .prepare(
          "INSERT INTO users (email, password_hash) VALUES (?, ?)"
        )
        .run(cleanEmail, passwordHash);

      return res.status(201).json({
        message: "Account created successfully.",
        userId: result.lastInsertRowid,
      });
    } catch (error) {
      console.error("Registration failed:", error);

      return res.status(500).json({
        error: "Unable to create account right now.",
      });
    }
  }
);

// -------------------------
// Legacy Login endpoint
// -------------------------

app.post(
  "/auth/login",
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {};

      if (
        typeof email !== "string" ||
        typeof password !== "string"
      ) {
        return res.status(400).json({
          error: "Email and password are required.",
        });
      }

      const cleanEmail = email.trim().toLowerCase();

      const user = db
        .prepare(
          "SELECT id, email, password_hash FROM users WHERE email = ?"
        )
        .get(cleanEmail) as
        | {
            id: number;
            email: string;
            password_hash: string;
          }
        | undefined;

      if (!user) {
        return res.status(401).json({
          error: "Invalid email or password.",
        });
      }

      const passwordMatches = await bcrypt.compare(
        password,
        user.password_hash
      );

      if (!passwordMatches) {
        return res.status(401).json({
          error: "Invalid email or password.",
        });
      }

      const jwtSecret = process.env.JWT_SECRET;

      if (!jwtSecret) {
        return res.status(500).json({
          error: "Server configuration error.",
        });
      }

      const token = jwt.sign(
        {
          userId: user.id,
          email: user.email,
        },
        jwtSecret,
        { expiresIn: "7d" }
      );

      return res.json({
        message: "Login successful.",
        token,
        user: {
          id: user.id,
          email: user.email,
        },
      });
    } catch (error) {
      console.error("Login failed:", error);

      return res.status(500).json({
        error: "Unable to log in right now.",
      });
    }
  }
);

// -------------------------
// Health check
// -------------------------

app.get("/", (_req: Request, res: Response) => {
  return res.json({
    success: true,
    message: "AI Mentor Gemini backend is running!",
    model: GEMINI_MODEL,
  });
});

// -------------------------
// AI lesson generation
// -------------------------

app.post(
  "/generate-lesson",
  rateLimit,
  authenticateSupabaseToken,
  async (req: SupabaseAuthRequest, res: Response) => {
    try {
      const { courseName, lessonTitle } = req.body ?? {};

      if (
        typeof courseName !== "string" ||
        typeof lessonTitle !== "string" ||
        !courseName.trim() ||
        !lessonTitle.trim()
      ) {
        return res.status(400).json({
          error: "Course name and lesson title are required.",
        });
      }

      if (
        courseName.trim().length > 100 ||
        lessonTitle.trim().length > 150
      ) {
        return res.status(400).json({
          error: "Course name or lesson title is too long.",
        });
      }

      const prompt = `
Create a detailed, high-quality educational lesson for a student.

COURSE: ${courseName.trim()}
LESSON TITLE: ${lessonTitle.trim()}

Requirements:
1. Explain the topic in beginner-friendly language.
2. Include clear learning objectives.
3. Explain important concepts step by step.
4. Include practical, real-world examples.
5. Include code examples in fenced code blocks when relevant.
6. Explain difficult terminology.
7. Include common mistakes and how to avoid them.
8. Include five practice questions.
9. Finish with a concise summary.

Use well-organized Markdown.
Use headings, bullet points, numbered lists and code blocks.
Keep the information accurate, useful and appropriate for students.
Do not include an answer key to the practice questions.
Return only the lesson content, without introductory comments.
`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        config: {
          maxOutputTokens: 2200,
        },
      });

      const content = response.text?.trim();

      if (!content) {
        return res.status(502).json({
          error:
            "AI could not generate lesson content. Please try again.",
        });
      }

      return res.json({
        success: true,
        content,
      });
    } catch (error) {
      console.error("Lesson generation failed:", error);

      return res.status(500).json({
        error:
          "Unable to generate the lesson right now. Please try again.",
      });
    }
  }
);

// -------------------------
// AI lesson improvement
// -------------------------

app.post(
  "/improve-lesson",
  rateLimit,
  authenticateSupabaseToken,
  async (req: SupabaseAuthRequest, res: Response) => {
    try {
      const {
        courseName,
        lessonTitle,
        content,
        action,
      } = req.body ?? {};

      const allowedActions = [
        "expand",
        "simplify",
        "correct",
        "organize",
      ];

      if (
        typeof courseName !== "string" ||
        typeof lessonTitle !== "string" ||
        typeof content !== "string" ||
        !courseName.trim() ||
        !lessonTitle.trim() ||
        !content.trim() ||
        typeof action !== "string" ||
        !allowedActions.includes(action)
      ) {
        return res.status(400).json({
          error:
            "Course, lesson title, lesson content, and a valid improvement action are required.",
        });
      }

      if (
        courseName.length > 100 ||
        lessonTitle.length > 150 ||
        content.length > 20000
      ) {
        return res.status(413).json({
          error:
            "Lesson content is too large. Please shorten it and try again.",
        });
      }

      const actionInstructions: Record<string, string> = {
        expand:
          "Expand the lesson with more detailed explanations, examples, practical applications, and useful subtopics. Keep it educational and accurate.",
        simplify:
          "Rewrite the lesson in simpler, beginner-friendly language. Explain difficult terms and use easy examples without removing important information.",
        correct:
          "Review the lesson carefully. Correct factual, conceptual, grammatical, and technical errors. Preserve correct information and do not invent facts.",
        organize:
          "Reorganize the lesson into a professional learning structure with clear headings, learning objectives, explanations, examples, lists, and a summary.",
      };

      const prompt = `
You are AI Mentor, a professional academic lesson editor.

Improve the following student lesson.

COURSE: ${courseName.trim()}
LESSON TITLE: ${lessonTitle.trim()}

REQUESTED CHANGE:
${actionInstructions[action]}

EXISTING LESSON:
${content.trim()}

REQUIREMENTS:
1. Preserve the original subject and lesson purpose.
2. Keep correct information.
3. Use clear, professional Markdown.
4. Use headings, paragraphs, lists, and code blocks when useful.
5. Keep programming examples accurate and properly formatted.
6. Do not add irrelevant content.
7. Do not include comments about the editing process.
8. Return only the complete revised lesson.
9. Preserve the language and writing script of the existing lesson. If it is Urdu, use Urdu script; if it is Roman Urdu, use Roman Urdu; if it is English, use English. Follow any explicit language instruction in the lesson.

Return the complete updated lesson, not a summary.
`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        config: {
          maxOutputTokens: 5000,
        },
      });

      const improvedContent = response.text?.trim();

      if (!improvedContent) {
        return res.status(502).json({
          error: "AI could not improve this lesson. Please try again.",
        });
      }

      return res.json({
        success: true,
        content: improvedContent,
      });
    } catch (error) {
      console.error("Lesson improvement failed:", error);

      return res.status(500).json({
        error:
          "Unable to improve the lesson right now. Please try again.",
      });
    }
  }
);


// -------------------------
// Audio transcription
// Returns only the spoken words; it does not answer the question.
// -------------------------

app.post(
  "/transcribe",
  rateLimit,
  authenticateSupabaseToken,
  async (req: SupabaseAuthRequest, res: Response) => {
    try {
      const { audioBase64, audioMimeType } = req.body ?? {};

      const allowedAudioTypes = [
        "audio/mp4",
        "audio/aac",
        "audio/mpeg",
        "audio/wav",
      ];

      if (
        typeof audioBase64 !== "string" ||
        !audioBase64.trim()
      ) {
        return res.status(400).json({
          error: "Audio recording is required.",
        });
      }

      if (
        typeof audioMimeType !== "string" ||
        !allowedAudioTypes.includes(audioMimeType)
      ) {
        return res.status(400).json({
          error: "Unsupported audio format.",
        });
      }

      if (audioBase64.length > 10_000_000) {
        return res.status(413).json({
          error: "Audio is too large. Please record a shorter message.",
        });
      }

      if (!isValidBase64(audioBase64)) {
        return res.status(400).json({
          error: "Audio data is invalid.",
        });
      }

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: audioMimeType,
                  data: audioBase64,
                },
              },
              {
                text:
                  "Transcribe the speech in this audio exactly as spoken. " +
                  "Return only the transcript, with no answer, explanation, " +
                  "introduction, quotation marks, or Markdown. " +
                  "Preserve the speaker's original language and wording. " +
                  "Do not translate. If the audio contains no intelligible speech, " +
                  "return an empty response.",
              },
            ],
          },
        ],
        config: {
          maxOutputTokens: 500,
        },
      });

      const transcript = response.text?.trim();

      if (!transcript) {
        return res.status(422).json({
          error: "No clear speech was detected. Please try recording again.",
        });
      }

      return res.json({
        success: true,
        transcript,
      });
    } catch (error) {
      console.error("Audio transcription failed:", error);

      return res.status(500).json({
        error: "Unable to transcribe the recording. Please try again.",
      });
    }
  }
);

// -------------------------
// Protected multimodal chat
// Automatic multilingual support
// Text, image and audio
// -------------------------

app.post(
  "/chat",
  rateLimit,
  authenticateSupabaseToken,
  async (req: SupabaseAuthRequest, res: Response) => {
    try {
      const {
        message,
        imageBase64,
        imageMimeType,
        audioBase64,
        audioMimeType,
      } = req.body ?? {};

      const cleanMessage =
        typeof message === "string" ? message.trim() : "";

      if (cleanMessage.length > 2000) {
        return res.status(400).json({
          error:
            "Message is too long. Maximum length is 2000 characters.",
        });
      }

      const hasImage =
        imageBase64 !== undefined && imageBase64 !== null;

      const hasAudio =
        audioBase64 !== undefined && audioBase64 !== null;

      if (hasImage && typeof imageBase64 !== "string") {
        return res.status(400).json({
          error: "Invalid image data.",
        });
      }

      if (hasAudio && typeof audioBase64 !== "string") {
        return res.status(400).json({
          error: "Invalid audio data.",
        });
      }

      if (!cleanMessage && !hasImage && !hasAudio) {
        return res.status(400).json({
          error:
            "Please enter a message, take a photo, or record audio.",
        });
      }

      if (hasImage && hasAudio) {
        return res.status(400).json({
          error:
            "Please send an image or audio recording separately.",
        });
      }

      const parts: any[] = [];

      if (cleanMessage) {
        parts.push({
          text: cleanMessage,
        });
      }

      // Image processing
      if (hasImage) {
        const allowedImageTypes = [
          "image/jpeg",
          "image/png",
          "image/webp",
        ];

        if (
          typeof imageMimeType !== "string" ||
          !allowedImageTypes.includes(imageMimeType)
        ) {
          return res.status(400).json({
            error: "Unsupported image format.",
          });
        }

        if (imageBase64.length > 8_000_000) {
          return res.status(413).json({
            error: "Image is too large. Please use a smaller image.",
          });
        }

        if (!isValidBase64(imageBase64)) {
          return res.status(400).json({
            error: "Image data is invalid.",
          });
        }

        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });

        if (!cleanMessage) {
          parts.unshift({
            text:
              "Carefully examine this image. Describe what is visible and help the student understand it. Explain relevant text, diagrams, objects, and concepts. Do not invent details.",
          });
        }
      }

      // Audio processing
      if (hasAudio) {
        const allowedAudioTypes = [
          "audio/mp4",
          "audio/aac",
          "audio/mpeg",
          "audio/wav",
        ];

        if (
          typeof audioMimeType !== "string" ||
          !allowedAudioTypes.includes(audioMimeType)
        ) {
          return res.status(400).json({
            error: "Unsupported audio format.",
          });
        }

        if (audioBase64.length > 10_000_000) {
          return res.status(413).json({
            error:
              "Audio is too large. Please record a shorter question.",
          });
        }

        if (!isValidBase64(audioBase64)) {
          return res.status(400).json({
            error: "Audio data is invalid.",
          });
        }

        parts.push({
          inlineData: {
            mimeType: audioMimeType,
            data: audioBase64,
          },
        });

        parts.push({
          text:
            "Listen to the attached audio, understand the student's spoken question, and answer it clearly. If it is unclear, politely ask the student to repeat it.",
        });
      }

      // Gemini response with automatic language detection
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,

        contents: [
          {
            role: "user",
            parts,
          },
        ],

        config: {
          systemInstruction: `
You are AI Mentor, a friendly, patient, intelligent and professional academic mentor.

YOUR LANGUAGE RULES:

1. Automatically identify the language used by the student in every message.
2. Reply in the same language as the student's latest message.
3. If the student writes in Urdu script, respond in Urdu script.
4. If the student writes in Roman Urdu, respond in natural Roman Urdu.
5. If the student writes in Hindi, respond in Hindi.
6. If the student writes in English, respond in English.
7. Support multilingual and mixed-language messages naturally, including Urdu-English and Hindi-English.
8. Do not translate the student's question unless requested.
9. If the student explicitly requests a different response language, follow that request.
10. For images containing text, explain the content in the language of the student's message.
11. For audio, identify the spoken language and respond in that language.
12. If the language is unclear, use the language of the clearest part of the message. If still uncertain, politely ask the student which language they prefer.

TEACHING RULES:

- Help with programming, mobile app development, artificial intelligence, mathematics, science, education, and career planning.
- Explain concepts clearly and step by step.
- Use beginner-friendly explanations when appropriate.
- Give practical examples.
- Use correct technical terminology.
- Do not invent facts or details.
- Adapt the difficulty to the student's apparent level.

FORMATTING RULES:

- Use professional Markdown.
- Use headings when an answer has multiple sections.
- Use bullet points and numbered steps where useful.
- Use fenced code blocks for programming examples.
- Use bold text to highlight important concepts.
- Keep simple answers concise and detailed answers well organized.
- Do not add unnecessary language labels or mention that you detected the language.

Always prioritize answering the student's actual question.
          `,

          maxOutputTokens: 1200,
        },
      });

      const reply = response.text?.trim();

      if (!reply) {
        return res.status(502).json({
          error: "AI did not return a response. Please try again.",
        });
      }

      return res.json({
        success: true,
        reply,
      });

    } catch (error) {
      console.error("Gemini request failed:", error);

      return res.status(500).json({
        error:
          "Unable to process your request right now. Please try again.",
      });
    }
  }
);


// -------------------------
// Protected multimodal chat
// Text, image and audio
// -------------------------

app.post(
  "/chat",
  rateLimit,
  authenticateSupabaseToken,
  async (req: SupabaseAuthRequest, res: Response) => {
    try {
      const {
        message,
        imageBase64,
        imageMimeType,
        audioBase64,
        audioMimeType,
      } = req.body ?? {};

      const cleanMessage =
        typeof message === "string" ? message.trim() : "";

      if (cleanMessage.length > 2000) {
        return res.status(400).json({
          error:
            "Message is too long. Maximum length is 2000 characters.",
        });
      }

      const hasImage = imageBase64 !== undefined && imageBase64 !== null;
      const hasAudio = audioBase64 !== undefined && audioBase64 !== null;

      if (
        hasImage &&
        typeof imageBase64 !== "string"
      ) {
        return res.status(400).json({
          error: "Invalid image data.",
        });
      }

      if (
        hasAudio &&
        typeof audioBase64 !== "string"
      ) {
        return res.status(400).json({
          error: "Invalid audio data.",
        });
      }

      if (!cleanMessage && !hasImage && !hasAudio) {
        return res.status(400).json({
          error:
            "Please enter a message, take a photo, or record audio.",
        });
      }

      if (hasImage && hasAudio) {
        return res.status(400).json({
          error:
            "Please send an image or audio recording separately.",
        });
      }

      const parts: any[] = [];

      if (cleanMessage) {
        parts.push({
          text: cleanMessage,
        });
      }

      // -------------------------
      // Image processing
      // -------------------------

      if (hasImage) {
        const allowedImageTypes = [
          "image/jpeg",
          "image/png",
          "image/webp",
        ];

        if (
          typeof imageMimeType !== "string" ||
          !allowedImageTypes.includes(imageMimeType)
        ) {
          return res.status(400).json({
            error: "Unsupported image format.",
          });
        }

        if (imageBase64.length > 8_000_000) {
          return res.status(413).json({
            error: "Image is too large. Please use a smaller image.",
          });
        }

        if (!isValidBase64(imageBase64)) {
          return res.status(400).json({
            error: "Image data is invalid.",
          });
        }

        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });

        if (!cleanMessage) {
          parts.unshift({
            text:
              "Carefully examine this image. Describe what is visible and help the student understand it. Explain relevant text, diagrams, objects, and concepts. Do not invent details.",
          });
        }
      }

      // -------------------------
      // Audio processing
      // -------------------------

      if (hasAudio) {
        const allowedAudioTypes = [
          "audio/mp4",
          "audio/aac",
          "audio/mpeg",
          "audio/wav",
        ];

        if (
          typeof audioMimeType !== "string" ||
          !allowedAudioTypes.includes(audioMimeType)
        ) {
          return res.status(400).json({
            error: "Unsupported audio format.",
          });
        }

        if (audioBase64.length > 10_000_000) {
          return res.status(413).json({
            error:
              "Audio is too large. Please record a shorter question.",
          });
        }

        if (!isValidBase64(audioBase64)) {
          return res.status(400).json({
            error: "Audio data is invalid.",
          });
        }

        parts.push({
          inlineData: {
            mimeType: audioMimeType,
            data: audioBase64,
          },
        });

        parts.push({
          text:
            "Listen to the attached audio, understand the student's spoken question, and answer it clearly. If the audio contains a question, answer that question. If it is unclear, politely ask the student to repeat it.",
        });
      }

      // -------------------------
      // Gemini response
      // -------------------------

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            role: "user",
            parts,
          },
        ],
        config: {
          systemInstruction:
            "You are AI Mentor, a friendly, patient and intelligent academic mentor. Help students with programming, mobile app development, artificial intelligence, mathematics, science, studies, career planning and learning. Explain concepts clearly and step by step. When analyzing images, describe visible details accurately and help the student understand them. When listening to audio, understand the spoken question and answer naturally. Do not invent details that are not present.",
          maxOutputTokens: 700,
        },
      });

      const reply = response.text?.trim();

      if (!reply) {
        return res.status(502).json({
          error: "AI did not return a response. Please try again.",
        });
      }

      return res.json({
        success: true,
        reply,
      });
    } catch (error) {
      console.error("Gemini request failed:", error);

      return res.status(500).json({
        error:
          "Unable to process your request right now. Please try again.",
      });
    }
  }
);

// -------------------------
// JSON parsing error handler
// -------------------------

app.use(
  (
    error: unknown,
    _req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const parserError = error as {
      type?: string;
      status?: number;
    };

    if (parserError.type === "entity.too.large") {
      return res.status(413).json({
        error:
          "Request is too large. Please use a smaller image or shorter audio recording.",
      });
    }

    if (parserError.type === "entity.parse.failed") {
      return res.status(400).json({
        error: "Invalid JSON request.",
      });
    }

    console.error("Server error:", error);

    return res.status(500).json({
      error: "An unexpected server error occurred.",
    });
  }
);

// -------------------------
// Start server
// -------------------------

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `AI Mentor Gemini backend running on port ${PORT}`
  );
  console.log(`Gemini model: ${GEMINI_MODEL}`);
});
