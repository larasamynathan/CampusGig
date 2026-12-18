// server/services/aiService.js
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { AppError } = require("../middleware/errorHandler");

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
const AI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 25000;

function isValidApiKey(key) {
  if (!key || typeof key !== "string") return false;
  const trimmed = key.trim();
  if (!trimmed) return false;
  const placeholders = [
    "your_gemini_api_key",
    "your_actual_gemini_api_key",
    "replace_with_gemini_api_key",
  ];
  return !placeholders.includes(trimmed.toLowerCase());
}

function isGeminiConfigured() {
  return isValidApiKey(process.env.GEMINI_API_KEY);
}

function getGeminiModelName() {
  return process.env.GEMINI_MODEL || DEFAULT_MODEL;
}

function getClient() {
  if (!isGeminiConfigured()) {
    throw new AppError(
      "Google Gemini AI is not configured. Please set a valid GEMINI_API_KEY in server/.env.",
      503
    );
  }
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY.trim());
}

function withTimeout(promise, ms = AI_TIMEOUT_MS) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new AppError("AI request timed out. Please try again.", 504));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

function mapGeminiError(err) {
  if (err instanceof AppError) return err;
  const msg = String(err?.message || "Gemini AI request failed");
  const status = err?.status || err?.statusCode;

  if (status === 429 || /quota|rate limit|resource exhausted/i.test(msg)) {
    return new AppError(
      "Gemini AI quota or rate limit reached. Please try again shortly.",
      429
    );
  }
  if (status === 401 || status === 403 || /api key|permission|unauthorized/i.test(msg)) {
    return new AppError(
      "Gemini AI authentication failed. Check GEMINI_API_KEY configuration on the server.",
      503
    );
  }
  return new AppError(
    "Gemini AI service is temporarily unavailable. Please try again later.",
    503
  );
}

function extractJSON(rawText) {
  if (!rawText || typeof rawText !== "string") {
    throw new AppError("AI returned an empty response.", 502);
  }
  let cleaned = rawText.trim();
  // Remove markdown ```json ... ``` fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    const firstBracket = cleaned.indexOf("[");
    const lastBracket = cleaned.lastIndexOf("]");

    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        // fall through
      }
    }
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      try {
        return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
      } catch {
        // fall through
      }
    }
    throw new AppError("AI returned an invalid structured response.", 502);
  }
}

async function generateWithFallback(prompt, { systemInstruction, generationConfig }) {
  const client = getClient();
  const primary = getGeminiModelName();
  const candidates = [primary, ...FALLBACK_MODELS.filter((m) => m !== primary)];

  let lastErr;
  for (const modelName of candidates) {
    try {
      const model = client.getGenerativeModel({
        model: modelName,
        ...(systemInstruction ? { systemInstruction } : {}),
        generationConfig,
      });
      const result = await withTimeout(model.generateContent(prompt));
      return result?.response?.text?.() || "";
    } catch (err) {
      lastErr = err;
      const status = err?.status || err?.statusCode;
      const msg = String(err?.message || "");
      const isModelUnavailable =
        status === 404 ||
        status === 503 ||
        /not found|no longer available|high demand|service unavailable/i.test(msg);
      if (!isModelUnavailable) {
        throw mapGeminiError(err);
      }
    }
  }
  throw mapGeminiError(lastErr);
}

async function generateJSON(prompt, { systemInstruction, temperature = 0.4 } = {}) {
  try {
    const text = await generateWithFallback(prompt, {
      systemInstruction,
      generationConfig: {
        temperature,
        responseMimeType: "application/json",
      },
    });
    return extractJSON(text);
  } catch (err) {
    throw mapGeminiError(err);
  }
}

async function generateText(prompt, { systemInstruction, temperature = 0.6 } = {}) {
  try {
    const text = await generateWithFallback(prompt, {
      systemInstruction,
      generationConfig: { temperature },
    });
    if (!text.trim()) {
      throw new AppError("AI returned an empty response.", 502);
    }
    return text.trim();
  } catch (err) {
    throw mapGeminiError(err);
  }
}

module.exports = {
  isGeminiConfigured,
  getGeminiModelName,
  generateJSON,
  generateText,
  extractJSON,
};
