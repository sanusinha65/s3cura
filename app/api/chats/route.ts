import { NextRequest, NextResponse } from "next/server";
import { loadUserChats, saveChat } from "@/lib/mongodb/chats";
import { verifyToken, extractTokenFromHeader } from "@/lib/auth/jwt";
import { Chat } from "@/types/chat";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const chats = await loadUserChats(payload.userId);
    return NextResponse.json({ chats });
  } catch (error) {
    console.error("Error loading chats:", error);
    return NextResponse.json(
      { error: "Failed to load chats" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const body = await request.json();
    const chat: Chat = {
      ...body,
      userId: payload.userId,
      updatedAt: new Date().toISOString(),
    };

    await saveChat(chat);
    return NextResponse.json({ chat });
  } catch (error) {
    console.error("Error saving chat:", error);
    return NextResponse.json(
      { error: "Failed to save chat" },
      { status: 500 }
    );
  }
}
