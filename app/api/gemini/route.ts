import { NextRequest, NextResponse } from "next/server";
import { generateResponse } from "@/lib/gemini/client";
import { requireAuth } from "@/lib/auth/middleware";

export async function POST(request: NextRequest) {
  try {
    // Require authentication
    const user = requireAuth(request);

    const body = await request.json();
    const { query } = body;

    if (!query || typeof query !== "string") {
      return NextResponse.json(
        { error: "Query is required and must be a string" },
        { status: 400 }
      );
    }

    const response = await generateResponse(query);

    return NextResponse.json({ response });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Unauthorized")) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    console.error("Error in Gemini API route:", error);
    // Surface a temporary-overload condition as 503 with the specific message
    // so the client can show a "try again" hint instead of a generic failure.
    const message =
      error instanceof Error ? error.message : "Failed to generate response";
    const isOverloaded = message.toLowerCase().includes("overloaded");
    return NextResponse.json(
      { error: message },
      { status: isOverloaded ? 503 : 500 }
    );
  }
}
