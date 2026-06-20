import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Chat } from "@/types/chat";

interface ChatState {
  chats: Chat[];
  activeChatId: string | null;
}

const initialState: ChatState = {
  chats: [],
  activeChatId: null,
};

// Pick the most-recently-updated chat as a sensible default selection.
function newestChatId(chats: Chat[]): string | null {
  if (chats.length === 0) return null;
  const sorted = [...chats].sort(
    (a, b) =>
      new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
  );
  return sorted[0].chatId;
}

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setChats: (state, action: PayloadAction<Chat[]>) => {
      state.chats = action.payload;
      // Keep the active chat if it still exists, otherwise pick the newest.
      const stillValid =
        state.activeChatId &&
        action.payload.some((c) => c.chatId === state.activeChatId);
      if (!stillValid) {
        state.activeChatId = newestChatId(action.payload);
      }
    },
    addChat: (state, action: PayloadAction<Chat>) => {
      const exists = state.chats.some(
        (c) => c.chatId === action.payload.chatId
      );
      if (!exists) {
        state.chats.push(action.payload);
      }
      state.activeChatId = action.payload.chatId;
    },
    setActiveChat: (state, action: PayloadAction<string | null>) => {
      state.activeChatId = action.payload;
    },
    renameChat: (
      state,
      action: PayloadAction<{ chatId: string; title: string }>
    ) => {
      const chat = state.chats.find((c) => c.chatId === action.payload.chatId);
      if (chat) {
        chat.title = action.payload.title;
        chat.updatedAt = new Date().toISOString();
      }
    },
    removeChat: (state, action: PayloadAction<string>) => {
      state.chats = state.chats.filter((c) => c.chatId !== action.payload);
      if (state.activeChatId === action.payload) {
        state.activeChatId = newestChatId(state.chats);
      }
    },
    clearChats: (state) => {
      state.chats = [];
      state.activeChatId = null;
    },
  },
});

export const {
  setChats,
  addChat,
  setActiveChat,
  renameChat,
  removeChat,
  clearChats,
} = chatSlice.actions;

export default chatSlice.reducer;
