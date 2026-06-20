import { NextRequest, NextResponse } from "next/server";
import { loadUserChats, saveChat } from "@/lib/mongodb/chats";
import { loadUserChains, updateChain } from "@/lib/mongodb/chains";
import { verifyToken, extractTokenFromHeader } from "@/lib/auth/jwt";
import { Chat } from "@/types/chat";

const DEFAULT_CHAT_ID = "chat-default";

// Idempotent migration: group any chains that predate the Chat entity (no
// chatId) into a single "Default" chat so legacy data is never lost.
async function migrateOrphanChains(userId: string, chats: Chat[]): Promise<Chat[]> {
  const chains = await loadUserChains(userId);
  const orphans = chains.filter((c) => !c.chatId);

  if (orphans.length === 0) {
    return chats;
  }

  let defaultChat = chats.find((c) => c.chatId === DEFAULT_CHAT_ID);
  if (!defaultChat) {
    const now = new Date().toISOString();
    defaultChat = {
      chatId: DEFAULT_CHAT_ID,
      userId,
      title: "Default",
      createdAt: now,
      updatedAt: now,
    };
    // Unique index on (userId, chatId) makes concurrent creates idempotent.
    await saveChat(defaultChat);
    chats = [...chats, defaultChat];
  }

  await Promise.all(
    orphans.map((chain) =>
      updateChain({ ...chain, chatId: DEFAULT_CHAT_ID, userId })
    )
  );

  return chats;
}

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

    let chats = await loadUserChats(payload.userId);
    chats = await migrateOrphanChains(payload.userId, chats);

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
    const now = new Date().toISOString();
    const chat: Chat = {
      chatId: body.chatId,
      title: body.title || "New Chat",
      userId: payload.userId,
      createdAt: body.createdAt || now,
      updatedAt: now,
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
