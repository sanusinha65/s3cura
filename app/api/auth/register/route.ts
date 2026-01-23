import { NextRequest, NextResponse } from "next/server";
import { createUser, getUserByEmail } from "@/lib/mongodb/users";
import { generateToken } from "@/lib/auth/jwt";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Basic validation
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return NextResponse.json(
        { error: "User already exists" },
        { status: 409 }
      );
    }

    // Create user
    const user = await createUser(email, password);

    // Generate token
    const token = generateToken({
      userId: user.userId,
      email: user.email,
    });

    return NextResponse.json({
      token,
      userId: user.userId,
      email: user.email,
    });
  } catch (error) {
    console.error("Error in register route:", error);
    return NextResponse.json(
      { error: "Failed to register user" },
      { status: 500 }
    );
  }
}
