import { AppDispatch, RootState } from "./store";
import { updateChat } from "./canvasSlice";
import { Chat } from "@/types/chat";

/**
 * Persist a whole chat (its embedded chains + nodes) to the DB as one document,
 * then merge the saved version back into state.
 */
export const saveChatToDB =
  (chatId: string, token: string) =>
  async (dispatch: AppDispatch, getState: () => RootState) => {
    const state = getState().canvas;

    const chat = state.chats.find((c: Chat) => c.chatId === chatId);
    if (!chat) {
      return;
    }

    const userId = getState().auth.userId;
    if (!userId) {
      return;
    }

    const payload: Chat = {
      ...chat,
      userId,
      updatedAt: new Date().toISOString(),
    };

    try {
      const response = await fetch(`/api/chats/${chatId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to save chat: ${response.status}`);
      }

      const saved = await response.json();
      dispatch(updateChat(saved.chat || payload));

      return { success: true, chat: saved.chat || payload };
    } catch (error) {
      console.error("Error saving chat:", error);
      throw error;
    }
  };
