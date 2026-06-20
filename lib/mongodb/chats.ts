import connectDB from "./connection";
import ChatModel from "./models/Chat";
import { Chat } from "@/types/chat";

export async function saveChat(chat: Chat): Promise<void> {
  await connectDB();
  await ChatModel.findOneAndUpdate(
    { userId: chat.userId, chatId: chat.chatId },
    chat,
    { upsert: true, new: true }
  );
}

export async function loadUserChats(userId: string): Promise<Chat[]> {
  try {
    await connectDB();
    const chats = await ChatModel.find({ userId }).lean();
    return chats as Chat[];
  } catch (error) {
    console.error("Error loading user chats:", error);
    return [];
  }
}

export async function getChat(
  userId: string,
  chatId: string
): Promise<Chat | null> {
  try {
    await connectDB();
    const chat = await ChatModel.findOne({ userId, chatId }).lean();
    return chat ? (chat as Chat) : null;
  } catch (error) {
    console.error("Error getting chat:", error);
    return null;
  }
}

export async function updateChat(chat: Chat): Promise<void> {
  await connectDB();
  await ChatModel.findOneAndUpdate(
    { userId: chat.userId, chatId: chat.chatId },
    chat,
    { upsert: true, new: true }
  );
}

export async function deleteChat(userId: string, chatId: string): Promise<void> {
  await connectDB();
  await ChatModel.findOneAndDelete({ userId, chatId });
}
