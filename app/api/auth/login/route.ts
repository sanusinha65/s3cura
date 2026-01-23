import { NextRequest, NextResponse } from "next/server";
import { verifyUser } from "@/lib/mongodb/users";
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

    // Verify user credentials
    const user = await verifyUser(email, password);
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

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
  } catch (error: any) {
    console.error("Error in login route:", error);
    
    // Check if it's a MongoDB connection error
    if (error?.name === "MongoServerSelectionError" || error?.message?.includes("SSL") || error?.message?.includes("TLS")) {
      return NextResponse.json(
        { 
          error: "Database connection failed. Please check your MongoDB connection string and network settings.",
          details: "SSL/TLS connection error. Ensure your MongoDB Atlas IP whitelist includes your current IP address."
        },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to login" },
      { status: 500 }
    );
  }
}
