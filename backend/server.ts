import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./database/database";

import { GoogleGenAI } from "@google/genai";
import cors from "cors";
import dotenv from "dotenv";
import express, { Request, Response } from "express";

dotenv.config();

const app = express();
const PORT = 3000;

app.disable("x-powered-by");

// -------------------------
// Basic security configuration
// -------------------------

// Limit JSON request body size
app.use(express.json({ limit: "10kb" }));

// CORS
app.use(
  cors({
    origin: true,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// -------------------------
// Simple in-memory rate limiter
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
  next: () => void
) {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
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
  console.error("Create a .env file in the AIMentor project root.");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey,
});


 // -------------------------
// JWT authentication
// -------------------------

type AuthRequest = Request & {
  user?: {
    userId: number;
    email: string;
  };
};

function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: () => void
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Authentication required.",
    });
  }

  const token = authHeader.substring(7);
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    console.error("JWT_SECRET is missing.");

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
// Register
// -------------------------

app.post(
  "/auth/register",
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (
        typeof email !== "string" ||
        typeof password !== "string"
      ) {
        return res.status(400).json({
          error: "Email and password are required.",
        });
      }

      const cleanEmail = email.trim().toLowerCase();

      if (cleanEmail.length === 0) {
        return res.status(400).json({
          error: "Email cannot be empty.",
        });
      }

      if (password.length < 8) {
        return res.status(400).json({
          error: "Password must be at least 8 characters.",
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
      console.error("Registration failed.");

      return res.status(500).json({
        error: "Unable to create account right now.",
      });
    }
  }
);

// -------------------------
// Login
// -------------------------

app.post(
  "/auth/login",
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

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
        console.error("JWT_SECRET is missing.");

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
        {
          expiresIn: "7d",
        }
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
      console.error("Login failed.");

      return res.status(500).json({
        error: "Unable to log in right now.",
      });
    }
  }
);

// -------------------------
// Health check
// -------------------------

app.get("/", (_req, res) => {
  res.json({
    message: "AI Mentor Gemini backend is running!",
  });
});

// -------------------------
// Protected Chat endpoint
// -------------------------

app.post(
  "/chat",
  rateLimit,
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { message } = req.body;

      // Make sure message is a string
      if (typeof message !== "string") {
        return res.status(400).json({
          error: "Message must be a string.",
        });
      }

      // Remove unnecessary spaces
      const cleanMessage = message.trim();

      // Reject empty messages
      if (cleanMessage.length === 0) {
        return res.status(400).json({
          error: "Message cannot be empty.",
        });
      }

      // Maximum message length
      if (cleanMessage.length > 2000) {
        return res.status(400).json({
          error:
            "Message is too long. Maximum length is 2000 characters.",
        });
      }

      // -------------------------
      // Gemini request
      // -------------------------

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: cleanMessage,
        config: {
          systemInstruction:
            "You are AI Mentor, a friendly and patient academic mentor. Help students with programming, mobile app development, artificial intelligence, studies, career planning, and learning. Explain concepts clearly and step by step.",
          maxOutputTokens: 500,
          temperature: 0.7,
        },
      });

      const reply = response.text;

      if (!reply) {
        return res.status(502).json({
          error: "AI did not return a response.",
        });
      }

      return res.json({
        reply,
      });
    } catch (error: unknown) {
      // Log only basic information on the server.
      // Do NOT send internal Gemini/API details to the mobile app.
      console.error("Gemini request failed.");

      if (error instanceof Error) {
        console.error(error.message);
      }

      return res.status(500).json({
        error: "Unable to process your request right now.",
      });
    }
  }
);

// -------------------------
// Start server
// -------------------------

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `AI Mentor Gemini backend running on http://localhost:${PORT}`
  );
});