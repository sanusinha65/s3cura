import { NextRequest, NextResponse } from "next/server";
import { loadUserChains, saveChain } from "@/lib/mongodb/chains";
import { verifyToken, extractTokenFromHeader } from "@/lib/auth/jwt";
import { Chain } from "@/types/chain";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    const chains = await loadUserChains(payload.userId);
    return NextResponse.json({ chains });
  } catch (error) {
    console.error("Error loading chains:", error);
    return NextResponse.json(
      { error: "Failed to load chains" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const chain: Chain = {
      ...body,
      userId: payload.userId,
      updatedAt: new Date().toISOString(),
    };

    await saveChain(chain);
    return NextResponse.json({ chain });
  } catch (error) {
    console.error("Error saving chain:", error);
    return NextResponse.json(
      { error: "Failed to save chain" },
      { status: 500 }
    );
  }
}
