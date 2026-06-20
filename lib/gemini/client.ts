import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY environment variable is not set");
}

const genAI = new GoogleGenerativeAI(apiKey);

// Primary model plus a fallback used when the primary is overloaded.
const PRIMARY_MODEL = "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-2.0-flash";

// HTTP statuses that are worth retrying — transient upstream conditions.
const RETRYABLE_STATUSES = new Set([429, 500, 503]);

function getStatus(error: unknown): number | undefined {
  const status = (error as { status?: number })?.status;
  if (typeof status === "number") return status;
  // The SDK sometimes only embeds the code in the message string.
  const msg = (error as Error)?.message || "";
  const match = msg.match(/\[(\d{3})\s/);
  return match ? parseInt(match[1], 10) : undefined;
}

function isRetryable(error: unknown): boolean {
  const status = getStatus(error);
  return status !== undefined && RETRYABLE_STATUSES.has(status);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function callModel(modelName: string, query: string): Promise<string> {
  const model = genAI.getGenerativeModel({ model: modelName });
  const result = await model.generateContent(query);
  const response = await result.response;
  return response.text();
}

export async function generateResponse(query: string): Promise<string> {
  const maxAttempts = 3;
  let lastError: unknown;

  // Retry the primary model with exponential backoff on transient errors.
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await callModel(PRIMARY_MODEL, query);
    } catch (error) {
      lastError = error;
      if (!isRetryable(error) || attempt === maxAttempts) break;
      const delay = 400 * 2 ** (attempt - 1); // 400ms, 800ms
      console.warn(
        `Gemini ${PRIMARY_MODEL} attempt ${attempt} failed (${getStatus(
          error
        )}); retrying in ${delay}ms`
      );
      await sleep(delay);
    }
  }

  // If the primary stayed unavailable, try the fallback model once.
  if (isRetryable(lastError)) {
    try {
      console.warn(
        `Gemini ${PRIMARY_MODEL} unavailable; falling back to ${FALLBACK_MODEL}`
      );
      return await callModel(FALLBACK_MODEL, query);
    } catch (error) {
      lastError = error;
    }
  }

  console.error("Error generating response from Gemini:", lastError);
  const status = getStatus(lastError);
  if (status === 503 || status === 429) {
    throw new Error(
      "The AI model is temporarily overloaded. Please try again in a moment."
    );
  }
  throw new Error("Failed to generate response from Gemini API");
}
