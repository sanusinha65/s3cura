import { NextRequest } from "next/server";
import { verifyToken, extractTokenFromHeader } from "./jwt";
import { AuthToken } from "@/types/user";

export interface AuthenticatedRequest extends NextRequest {
  user?: AuthToken;
}

export function requireAuth(request: NextRequest): AuthToken {
  const authHeader = request.headers.get("authorization");
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    throw new Error("Unauthorized: No token provided");
  }

  const payload = verifyToken(token);
  if (!payload) {
    throw new Error("Unauthorized: Invalid token");
  }

  return payload;
}
