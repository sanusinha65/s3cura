import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/mindmap";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongoose: MongooseCache | undefined;
}

let cached: MongooseCache = global.mongoose || { conn: null, promise: null };

if (!global.mongoose) {
  global.mongoose = cached;
}

async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000, // 10 seconds timeout
      socketTimeoutMS: 45000, // 45 seconds socket timeout
    };

    // For MongoDB Atlas (mongodb+srv://), ensure SSL/TLS is properly configured
    if (MONGODB_URI.includes("mongodb+srv://")) {
      // SSL/TLS is automatically enabled for mongodb+srv:// connections
      // But we can explicitly set it if needed
      opts.tls = true;
      opts.tlsAllowInvalidCertificates = false;
      
      // Ensure connection string has proper parameters
      // These are usually in the URI, but we set them as defaults
      if (!MONGODB_URI.includes("retryWrites")) {
        opts.retryWrites = true;
      }
      if (!MONGODB_URI.includes("w=")) {
        opts.w = "majority";
      }
    }

    cached.promise = mongoose.connect(MONGODB_URI, opts)
      .then((mongoose) => {
        console.log("✅ MongoDB connected successfully");
        return mongoose;
      })
      .catch((error) => {
        console.error("❌ MongoDB connection error:", error.message);
        throw error;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    // Clear the cached connection on error
    cached.conn = null;
    throw e;
  }

  return cached.conn;
}

export default connectDB;
