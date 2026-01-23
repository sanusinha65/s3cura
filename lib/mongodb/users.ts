import connectDB from "./connection";
import UserModel from "./models/User";
import { User } from "@/types/user";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { v4 as uuidv4 } from "uuid";

export async function createUser(
  email: string,
  password: string
): Promise<User> {
  await connectDB();
  
  const userId = uuidv4();
  const passwordHash = await hashPassword(password);
  const createdAt = new Date().toISOString();

  const user = new UserModel({
    userId,
    email,
    passwordHash,
    createdAt,
  });

  await user.save();
  return user.toObject();
}

export async function getUserByEmail(email: string): Promise<User | null> {
  try {
    await connectDB();
    const user = await UserModel.findOne({ email }).lean();
    return user ? (user as User) : null;
  } catch (error) {
    console.error("Error getting user by email:", error);
    return null;
  }
}

export async function getUserById(userId: string): Promise<User | null> {
  try {
    await connectDB();
    const user = await UserModel.findOne({ userId }).lean();
    return user ? (user as User) : null;
  } catch (error) {
    console.error("Error getting user by ID:", error);
    return null;
  }
}

export async function verifyUser(
  email: string,
  password: string
): Promise<User | null> {
  const user = await getUserByEmail(email);
  if (!user) {
    return null;
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    return null;
  }

  return user;
}
