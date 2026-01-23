import connectDB from "@/lib/mongodb/connection";

async function testConnection() {
  try {
    console.log("Testing MongoDB connection...");
    const mongoose = await connectDB();
    console.log("✅ MongoDB connected successfully!");
    console.log(`Database: ${mongoose.connection.db.databaseName}`);
    console.log(`Host: ${mongoose.connection.host}`);
    console.log(`Port: ${mongoose.connection.port}`);
    process.exit(0);
  } catch (error) {
    console.error("❌ MongoDB connection failed:");
    console.error(error);
    process.exit(1);
  }
}

testConnection();
