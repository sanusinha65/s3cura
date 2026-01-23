import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface AuthState {
  token: string | null;
  userId: string | null;
  email: string | null;
  isAuthenticated: boolean;
}

// Load initial state from localStorage (client-side only)
const loadAuthFromStorage = (): Partial<AuthState> => {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const stored = localStorage.getItem("auth");
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        token: parsed.token || null,
        userId: parsed.userId || null,
        email: parsed.email || null,
        isAuthenticated: parsed.isAuthenticated || false,
      };
    }
  } catch (error) {
    // Ignore parsing errors
  }

  return {};
};

const initialState: AuthState = {
  token: null,
  userId: null,
  email: null,
  isAuthenticated: false,
  ...loadAuthFromStorage(),
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuth: (
      state,
      action: PayloadAction<{
        token: string;
        userId: string;
        email: string;
      }>
    ) => {
      state.token = action.payload.token;
      state.userId = action.payload.userId;
      state.email = action.payload.email;
      state.isAuthenticated = true;

      // Persist to localStorage
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(
            "auth",
            JSON.stringify({
              token: action.payload.token,
              userId: action.payload.userId,
              email: action.payload.email,
              isAuthenticated: true,
            })
          );
        } catch (error) {
          // Ignore localStorage errors (quota exceeded, etc.)
        }
      }
    },
    clearAuth: (state) => {
      state.token = null;
      state.userId = null;
      state.email = null;
      state.isAuthenticated = false;

      // Clear from localStorage
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("auth");
        } catch (error) {
          // Ignore errors
        }
      }
    },
  },
});

export const { setAuth, clearAuth } = authSlice.actions;
export default authSlice.reducer;
