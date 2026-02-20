import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import { randomBytes } from "crypto";
import { analyzeMessage } from "./aiEngine.js";
import { appendTrainingExample } from "./trainingLogger.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.send("MindScoreAI Backend Running");
});

const PORT = Number(process.env.PORT || 5000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/mindscoreai";

const anonymousUserSchema = new mongoose.Schema(
  {
    anonymousId: { type: String, required: true, unique: true },
    accessToken: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

const resultSchema = new mongoose.Schema(
  {
    email: { type: String, required: true },
    score: { type: Number, required: true },
    message: { type: String, required: true },
  },
  { timestamps: true }
);

const assessmentReportSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    walletAddress: { type: String, default: null },
    answers: { type: Array, required: true },
    summary: { type: String, required: true },
    riskLevel: { type: String, required: true },
    riskScore: { type: Number, required: true },
    recommendations: { type: Array, required: true },
    scoreBreakdown: { type: Object, default: {} },
    doctorHandoffStatus: { type: String, default: "pending_review" },
    assignedDoctor: { type: Object, default: null },
  },
  { timestamps: true }
);

const AnonymousUser = mongoose.models.AnonymousUser || mongoose.model("AnonymousUser", anonymousUserSchema);
const Result = mongoose.models.Result || mongoose.model("Result", resultSchema);
const AssessmentReport =
  mongoose.models.AssessmentReport || mongoose.model("AssessmentReport", assessmentReportSchema);

const inMemoryAnonymousUsers = new Map();
const inMemoryResults = [];
const inMemoryAssessmentReports = [];

const DEFAULT_QUESTIONS = [
  {
    id: "q1",
    question: "How often have you felt stressed this week?",
    options: [
      { label: "Rarely", score: 1 },
      { label: "Sometimes", score: 2 },
      { label: "Often", score: 3 },
      { label: "Almost always", score: 4 },
    ],
  },
  {
    id: "q2",
    question: "How well did you sleep recently?",
    options: [
      { label: "Very well", score: 1 },
      { label: "Okay", score: 2 },
      { label: "Poorly", score: 3 },
      { label: "Very poorly", score: 4 },
    ],
  },
];

const ASSESSMENT_QUESTIONS = [
  {
    id: "a1",
    order: 1,
    inputType: "scale_1_10",
    question:
      "On a scale of 1-10, how would you rate your overall mood in the past week? (1 = very low/negative mood, 10 = very high/positive mood)",
  },
  {
    id: "a2",
    order: 2,
    inputType: "text",
    question:
      "Reflecting on your mood rating, what factors or events do you think contributed to how you feel?",
  },
  {
    id: "a3",
    order: 3,
    inputType: "scale_1_10",
    question:
      "On a scale of 1-10, how stressed have you felt recently? (1 = not at all stressed, 10 = extremely stressed)",
  },
  {
    id: "a4",
    order: 4,
    inputType: "text",
    question: "Thinking about your stress level, describe your main sources of stress or pressure right now.",
  },
  {
    id: "a5",
    order: 5,
    inputType: "scale_1_10",
    question:
      "On a scale of 1-10, how would you rate your typical energy level or fatigue? (1 = very low energy/fatigued, 10 = very high energy)",
  },
  {
    id: "a6",
    order: 6,
    inputType: "text",
    question: "What factors tend to affect your energy or fatigue levels?",
  },
  {
    id: "a7",
    order: 7,
    inputType: "scale_1_10",
    question:
      "On a scale of 1-10, how restful has your sleep been lately? (1 = not restful at all, 10 = very restful)",
  },
  {
    id: "a8",
    order: 8,
    inputType: "text",
    question: "Describe any sleep patterns or issues you have noticed lately.",
  },
  {
    id: "a9",
    order: 9,
    inputType: "text",
    question: "When you are feeling stressed or down, what kinds of thoughts come to mind?",
  },
  {
    id: "a10",
    order: 10,
    inputType: "scale_1_5",
    question:
      "On a scale of 1-5, how supported do you feel by friends or family? (1 = not supported, 5 = very supported)",
  },
  {
    id: "a11",
    order: 11,
    inputType: "text",
    question: "Who are the main people or groups you turn to for support when you are upset or stressed?",
  },
  {
    id: "a12",
    order: 12,
    inputType: "text",
    question: "What strategies or activities do you use to cope with stress or difficult emotions?",
  },
  {
    id: "a13",
    order: 13,
    inputType: "scale_1_5",
    question:
      "On a scale of 1-5, how effective are these coping strategies in helping you manage stress? (1 = not effective, 5 = very effective)",
  },
  {
    id: "a14",
    order: 14,
    inputType: "text",
    question: "Is there something you would like to change or add to your coping methods?",
  },
  {
    id: "a15",
    order: 15,
    inputType: "text",
    question:
      "Finally, reflecting on all your answers above, what is one positive step you could take now to support your mental well-being?",
  },
];

function makeToken(value) {
  return Buffer.from(value).toString("base64url");
}

function decodeToken(token) {
  try {
    return Buffer.from(token, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

function generateAccessToken() {
  return `msai_${randomBytes(24).toString("hex")}`;
}

function getUserIdFromAuth(req) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) return null;

  const token = auth.slice(7).trim();
  if (!token) return null;

  if (token.startsWith("msai_")) {
    return `anon:${token}`;
  }

  const decoded = decodeToken(token);
  return decoded || token;
}

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

function extractFirstNumber(text) {
  const match = (text || "").toString().match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function buildAssessmentReport(answers = []) {
  const normalizedAnswers = answers.map((a) => ({
    questionId: a?.questionId,
    answer: (a?.answer || "").toString(),
    answerLower: (a?.answer || "").toString().toLowerCase(),
  }));

  const answerById = Object.fromEntries(normalizedAnswers.map((a) => [a.questionId, a]));

  const mood = extractFirstNumber(answerById.a1?.answer || "");
  const stress = extractFirstNumber(answerById.a3?.answer || "");
  const energy = extractFirstNumber(answerById.a5?.answer || "");
  const sleep = extractFirstNumber(answerById.a7?.answer || "");
  const support = extractFirstNumber(answerById.a10?.answer || "");
  const coping = extractFirstNumber(answerById.a13?.answer || "");

  const joined = normalizedAnswers.map((a) => a.answerLower).join(" ");
  const highRiskWords = ["suicide", "self harm", "kill myself", "end my life", "die"];
  const distressWords = ["panic", "hopeless", "worthless", "overwhelmed", "anxious", "lonely", "burnout"];

  let riskScore = 30;
  if (typeof mood === "number") riskScore += (10 - Math.max(1, Math.min(10, mood))) * 3;
  if (typeof stress === "number") riskScore += Math.max(1, Math.min(10, stress)) * 3;
  if (typeof sleep === "number") riskScore += (10 - Math.max(1, Math.min(10, sleep))) * 2;
  if (typeof energy === "number") riskScore += (10 - Math.max(1, Math.min(10, energy))) * 2;
  if (typeof support === "number") riskScore += (5 - Math.max(1, Math.min(5, support))) * 4;
  if (typeof coping === "number") riskScore += (5 - Math.max(1, Math.min(5, coping))) * 3;

  if (highRiskWords.some((w) => joined.includes(w))) riskScore += 35;
  riskScore += distressWords.filter((w) => joined.includes(w)).length * 4;

  riskScore = Math.max(0, Math.min(100, Math.round(riskScore)));

  let riskLevel = "low";
  if (riskScore >= 75) riskLevel = "high";
  else if (riskScore >= 45) riskLevel = "moderate";

  const summary =
    riskLevel === "high"
      ? "The responses indicate high emotional distress with significant stress burden and reduced coping resilience."
      : riskLevel === "moderate"
      ? "The responses indicate moderate distress with identifiable stress patterns and actionable support needs."
      : "The responses indicate relatively stable emotional functioning with scope for preventive self-care support.";

  const recommendations =
    riskLevel === "high"
      ? [
          "Prioritize urgent clinician review and proactive outreach.",
          "Offer same-day counseling connection and safety check.",
          "Create a short-term stabilization plan (sleep, hydration, support contact, daily check-ins).",
        ]
      : riskLevel === "moderate"
      ? [
          "Schedule a mental health consultation within 3-5 days.",
          "Track triggers, mood, sleep, and energy daily for 2 weeks.",
          "Strengthen coping plan with one supportive contact and one calming practice per day.",
        ]
      : [
          "Continue weekly self check-ins and maintain consistent routines.",
          "Protect sleep and activity habits to sustain current stability.",
          "Use reflective journaling and stress prevention micro-practices.",
        ];

  const scoreBreakdown = { mood, stress, energy, sleep, support, coping };

  return { riskScore, riskLevel, summary, recommendations, scoreBreakdown };
}

app.post("/api/auth/anonymous-signup", async (req, res) => {
  const { anonymousId } = req.body || {};

  if (!anonymousId || typeof anonymousId !== "string") {
    return res.status(400).json({ message: "anonymousId is required" });
  }

  try {
    if (isMongoReady()) {
      const existing = await AnonymousUser.findOne({ anonymousId }).lean();
      if (existing) {
        return res.status(409).json({ message: "Token already issued for this user" });
      }

      const accessToken = generateAccessToken();
      await AnonymousUser.create({ anonymousId, accessToken });
      return res.status(201).json({ token: accessToken });
    }

    if (inMemoryAnonymousUsers.has(anonymousId)) {
      return res.status(409).json({ message: "Token already issued for this user" });
    }

    const accessToken = generateAccessToken();
    inMemoryAnonymousUsers.set(anonymousId, accessToken);
    return res.status(201).json({ token: accessToken });
  } catch (err) {
    return res.status(500).json({ message: "Anonymous signup failed", error: err.message });
  }
});

app.post("/api/auth/register", (_req, res) => {
  return res.status(410).json({ message: "Email signup disabled. Use /api/auth/anonymous-signup" });
});

app.post("/api/auth/login", (_req, res) => {
  return res.status(410).json({ message: "Login disabled. Use signup token flow." });
});

app.get("/api/auth/me", async (req, res) => {
  const userId = getUserIdFromAuth(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  return res.json({ user: { id: userId } });
});

app.get("/api/questions", (_req, res) => {
  return res.json({ questions: DEFAULT_QUESTIONS });
});

app.post("/api/questions/submit-answers", (req, res) => {
  const { answers } = req.body || {};
  const normalized = Array.isArray(answers) ? answers : [];
  const score = normalized.reduce((sum, a) => sum + Number(a?.selectedOptionScore || 0), 0);

  let message = "You're doing well. Keep tracking your emotional patterns.";
  if (score >= 6) message = "Your responses suggest elevated stress. Consider a short recovery break.";
  if (score >= 8) message = "High stress trend detected. Please prioritize rest and support today.";

  return res.json({ score, message });
});

app.post("/api/questions/seed", (_req, res) => {
  return res.json({ message: "Questions available", count: DEFAULT_QUESTIONS.length });
});

app.get("/api/assessment/questions", (_req, res) => {
  return res.json({ questions: ASSESSMENT_QUESTIONS });
});

app.post("/api/assessment/report", async (req, res) => {
  const userId = getUserIdFromAuth(req) || "guest_user";
  const { answers, walletAddress } = req.body || {};

  if (!Array.isArray(answers) || answers.length === 0) {
    return res.status(400).json({ message: "answers array is required" });
  }

  const { riskScore, riskLevel, summary, recommendations, scoreBreakdown } = buildAssessmentReport(answers);

  const reportPayload = {
    userId,
    walletAddress: walletAddress || null,
    answers,
    summary,
    riskLevel,
    riskScore,
    recommendations,
    scoreBreakdown,
    doctorHandoffStatus: "pending_review",
    assignedDoctor: null,
  };

  try {
    if (isMongoReady()) {
      const report = await AssessmentReport.create(reportPayload);
      return res.status(201).json(report);
    }

    const report = {
      ...reportPayload,
      _id: `r_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    inMemoryAssessmentReports.push(report);
    return res.status(201).json(report);
  } catch (err) {
    return res.status(500).json({ message: "Failed to generate report", error: err.message });
  }
});

app.get("/api/assessment/report/latest", async (req, res) => {
  const userId = getUserIdFromAuth(req) || "guest_user";

  try {
    if (isMongoReady()) {
      const latest = await AssessmentReport.findOne({ userId }).sort({ createdAt: -1 }).lean();
      if (!latest) return res.status(404).json({ message: "No assessment report found" });
      return res.json(latest);
    }

    const latest = [...inMemoryAssessmentReports].reverse().find((r) => r.userId === userId);
    if (!latest) return res.status(404).json({ message: "No assessment report found" });
    return res.json(latest);
  } catch (err) {
    return res.status(500).json({ message: "Failed to fetch latest report", error: err.message });
  }
});

app.get("/api/doctor/queue", async (_req, res) => {
  try {
    if (isMongoReady()) {
      const queue = await AssessmentReport.find({ doctorHandoffStatus: "pending_review" })
        .sort({ createdAt: -1 })
        .lean();
      return res.json({ queue });
    }

    const queue = inMemoryAssessmentReports
      .filter((r) => r.doctorHandoffStatus === "pending_review")
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.json({ queue });
  } catch (err) {
    return res.status(500).json({ message: "Failed to fetch doctor queue", error: err.message });
  }
});

app.post("/api/doctor/queue/:id/assign", async (req, res) => {
  const { id } = req.params;
  const { doctorName, doctorId } = req.body || {};

  if (!doctorName || !doctorId) {
    return res.status(400).json({ message: "doctorName and doctorId are required" });
  }

  try {
    if (isMongoReady()) {
      const updated = await AssessmentReport.findByIdAndUpdate(
        id,
        {
          $set: {
            doctorHandoffStatus: "assigned",
            assignedDoctor: { doctorName, doctorId, assignedAt: new Date().toISOString() },
          },
        },
        { new: true }
      ).lean();

      if (!updated) return res.status(404).json({ message: "Report not found" });
      return res.json(updated);
    }

    const idx = inMemoryAssessmentReports.findIndex((r) => r._id === id);
    if (idx === -1) return res.status(404).json({ message: "Report not found" });

    inMemoryAssessmentReports[idx] = {
      ...inMemoryAssessmentReports[idx],
      doctorHandoffStatus: "assigned",
      assignedDoctor: { doctorName, doctorId, assignedAt: new Date().toISOString() },
      updatedAt: new Date().toISOString(),
    };
    return res.json(inMemoryAssessmentReports[idx]);
  } catch (err) {
    return res.status(500).json({ message: "Failed to assign doctor", error: err.message });
  }
});

app.post("/api/result", async (req, res) => {
  const userId = getUserIdFromAuth(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { score, message } = req.body || {};
  if (typeof score !== "number" || !message) {
    return res.status(400).json({ message: "score and message are required" });
  }

  try {
    if (isMongoReady()) {
      const saved = await Result.create({ email: userId, score, message });
      return res.status(201).json(saved);
    }

    const saved = { email: userId, score, message, createdAt: new Date().toISOString() };
    inMemoryResults.push(saved);
    return res.status(201).json(saved);
  } catch (err) {
    return res.status(500).json({ message: "Failed to save result", error: err.message });
  }
});

app.get("/api/result/latest", async (req, res) => {
  const userId = getUserIdFromAuth(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    if (isMongoReady()) {
      const latest = await Result.findOne({ email: userId }).sort({ createdAt: -1 }).lean();
      if (!latest) {
        return res.status(404).json({ message: "No result found" });
      }
      return res.json(latest);
    }

    const latest = [...inMemoryResults].reverse().find((r) => r.email === userId);
    if (!latest) {
      return res.status(404).json({ message: "No result found" });
    }

    return res.json(latest);
  } catch (err) {
    return res.status(500).json({ message: "Failed to fetch result", error: err.message });
  }
});

app.post("/api/blockchain/token", (req, res) => {
  const { address } = req.body || {};
  if (!address) {
    return res.status(400).json({ message: "Wallet address is required" });
  }

  const token = makeToken(`wallet:${address}`);
  return res.json({ token, address });
});

app.post("/api/blockchain/analyze", (req, res) => {
  const message = (req.body?.message || "").toString();
  const { sentiment, analysis, tags } = analyzeMessage(message);

  void appendTrainingExample({
    source: "chat_analyze",
    userMessage: message,
    assistantResponse: analysis,
    sentiment,
    tags,
  });

  return res.json({ sentiment, analysis, tags });
});

app.post("/api/ai/feedback", async (req, res) => {
  const { userMessage, assistantResponse, correctedResponse, rating, tags } = req.body || {};

  if (!userMessage || !assistantResponse) {
    return res.status(400).json({ message: "userMessage and assistantResponse are required" });
  }

  await appendTrainingExample({
    source: "user_feedback",
    userMessage,
    assistantResponse,
    correctedResponse: correctedResponse || null,
    rating: typeof rating === "number" ? rating : null,
    tags: Array.isArray(tags) ? tags : [],
  });

  return res.json({ message: "Feedback stored" });
});

app.post("/api/emotion", (req, res) => {
  const text = (req.body?.text || "").toString().toLowerCase();
  const negativeWords = ["sad", "anxious", "stress", "depressed", "angry"];
  const score = Math.max(1, 10 - negativeWords.filter((w) => text.includes(w)).length * 2);
  const emotion = score >= 7 ? "positive" : score >= 4 ? "neutral" : "negative";

  return res.json({ emotion, score });
});

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err.message));

const server = app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Set a different PORT in environment and retry.`);
    process.exit(1);
  }

  console.error("Server startup error:", err);
  process.exit(1);
});
