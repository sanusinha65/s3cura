# Getting Started - Everything You Need to Know

## ✅ Setup Complete!

Your environment is configured and ready to go:

- ✅ MongoDB connection verified
- ✅ MongoDB URI configured
- ✅ JWT Secret set
- ✅ Gemini API key configured

## 🚀 How to Run

### Step 1: Start the Development Server

```bash
npm run dev
```

### Step 2: Open Your Browser

Go to: **http://localhost:3000**

### Step 3: Sign Up

1. Click on "Sign Up" or go to `/signup`
2. Create your account
3. You'll be automatically logged in

**What happens behind the scenes:**
- The `users` collection is created automatically in MongoDB
- Your user account is saved
- You receive a JWT token for authentication

### Step 4: Create Your First Mindmap

1. You'll see the infinite canvas
2. Type a question in the floating query bar at the bottom
3. Press Enter or click "Send"
4. Wait for the AI response (from Gemini)
5. Your first node appears on the canvas!

**What happens behind the scenes:**
- The `chains` collection is created automatically
- Your chain is saved to MongoDB
- The node is displayed on the canvas

## 📊 About MongoDB "Migrations"

### ❌ No Migrations Needed!

MongoDB doesn't work like SQL databases. There are **no migration files** to run.

**Collections are created automatically:**
- When you sign up → `users` collection is created
- When you create a chain → `chains` collection is created
- Indexes are created automatically by Mongoose models

### ✅ What Gets Created Automatically

**Users Collection:**
- Index on `userId` (unique)
- Index on `email` (unique)

**Chains Collection:**
- Compound index on `userId` + `chainId` (unique)

## 🧪 Testing Your Setup

### Test Database Connection

```bash
npm run test:db
```

This verifies:
- ✅ MongoDB connection works
- ✅ Database operations work
- ✅ Collections can be created

### Test the Application

1. **Start the server**: `npm run dev`
2. **Sign up**: Create an account
3. **Create a query**: Ask a question
4. **Check MongoDB**: Your data should be there!

## 📁 Your Environment Variables

Located in `.env`:

```env
GEMINI_API_KEY=your_key_here
MONGODB_URI=mongodb+srv://...@cluster.mongodb.net/mindmap
JWT_SECRET=your_secret_here
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## 🔍 Verify Everything Works

### 1. Database Connection ✅
```bash
npm run test:db
```
**Expected**: "✅ MongoDB connected successfully!"

### 2. Start the App
```bash
npm run dev
```
**Expected**: Server starts on http://localhost:3000

### 3. Sign Up
- Go to `/signup`
- Create account
- **Expected**: Redirected to main canvas

### 4. Create First Chain
- Type a question
- **Expected**: Node appears with AI response

## 🆘 Common Issues

### "MongoDB connection failed"
- Run `npm run test:db` to see detailed error
- Check your MongoDB URI in `.env`
- Verify network access in MongoDB Atlas

### "GEMINI_API_KEY not set"
- Check `.env` file has `GEMINI_API_KEY` (not `NEXT_PUBLIC_GEMINI_API_KEY`)
- Restart the dev server after changing `.env`

### "Cannot find module"
- Run `npm install` to install dependencies

## 📚 Next Steps

1. ✅ **You're ready!** Start with `npm run dev`
2. 📖 Read [README.md](./README.md) for architecture details
3. 🔧 See [SETUP.md](./SETUP.md) for detailed setup instructions
4. 🎨 **Start creating mindmaps!**

---

**Everything is set up. Just run `npm run dev` and start building! 🚀**
