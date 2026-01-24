// @ts-nocheck
import { NextRequest, NextResponse } from "next/server";
import { getChain, updateChain, deleteChain } from "@/lib/mongodb/chains";
import { verifyToken, extractTokenFromHeader } from "@/lib/auth/jwt";
import { Chain } from "@/types/chain";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chainId: string }> }
) {
  try {
    const { chainId } = await params;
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

    const chain = await getChain(payload.userId, chainId);
    if (!chain) {
      return NextResponse.json(
        { error: "Chain not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ chain });
  } catch (error) {
    console.error("Error getting chain:", error);
    return NextResponse.json(
      { error: "Failed to get chain" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ chainId: string }> }
) {
  try {
    const { chainId } = await params;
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
      chainId: chainId,
      userId: payload.userId,
      updatedAt: new Date().toISOString(),
    };

    await updateChain(chain);
    return NextResponse.json({ chain });
  } catch (error) {
    console.error("Error updating chain:", error);
    return NextResponse.json(
      { error: "Failed to update chain" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ chainId: string }> }
) {
  try {
    const { chainId } = await params;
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

    await deleteChain(payload.userId, chainId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting chain:", error);
    return NextResponse.json(
      { error: "Failed to delete chain" },
      { status: 500 }
    );
  }
}
