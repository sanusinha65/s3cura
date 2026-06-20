// @ts-nocheck
import mongoose, { Schema, Model } from "mongoose";
import { Chat } from "@/types/chat";

const ChatSchema = new Schema<Chat>(
  {
    chatId: {
      type: String,
      required: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    chains: {
      type: Array,
      required: true,
    },
    createdAt: {
      type: String,
      required: true,
    },
    updatedAt: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: false,
  }
);

// Compound index for efficient, owner-scoped queries
ChatSchema.index({ userId: 1, chatId: 1 }, { unique: true });

const ChatModel: Model<Chat> =
  mongoose.models.Chat || mongoose.model<Chat>("Chat", ChatSchema);

export default ChatModel;
