# Setup Guide

This guide will walk you through setting up all the required services and environment variables for the AI Mindmap Canvas application.

## Step 1: Create Environment File

1. Copy the example environment file:
   ```bash
   cp .env.example .env.local
   ```

2. Open `.env.local` in your editor - this file will contain your actual credentials.

## Step 2: Get Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click on "Get API Key" in the left sidebar
4. Click "Create API Key" and select a project (or create a new one)
5. Copy the generated API key
6. Paste it in `.env.local`:
   ```
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```

## Step 3: Set Up MongoDB

### 3.1 Install MongoDB Locally (Option A - Recommended for Development)

1. **Download MongoDB Community Server:**
   - Visit [MongoDB Download Center](https://www.mongodb.com/try/download/community)
   - Download MongoDB Community Server for your operating system
   - Follow installation instructions

2. **Start MongoDB:**
   - **Windows**: MongoDB should start as a service automatically, or run `mongod` from command prompt
   - **macOS**: `brew services start mongodb-community` (if installed via Homebrew)
   - **Linux**: `sudo systemctl start mongod`

3. **Verify MongoDB is running:**
   ```bash
   mongosh
   ```
   If it connects successfully, MongoDB is running.

4. **Add to `.env.local`:**
   ```
   MONGODB_URI=mongodb://localhost:27017/mindmap
   ```

### 3.2 Use MongoDB Atlas (Option B - Cloud Database)

1. **Create MongoDB Atlas Account:**
   - Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Sign up for a free account (M0 cluster is free forever)

2. **Create a Cluster:**
   - Click "Build a Database"
   - Choose "M0 FREE" tier
   - Select a cloud provider and region
   - Click "Create"

3. **Set Up Database Access:**
   - Go to "Database Access" → "Add New Database User"
   - Create a username and password
   - Set privileges to "Atlas admin" (for development) or create custom role
   - Click "Add User"

4. **Set Up Network Access:**
   - Go to "Network Access" → "Add IP Address"
   - Click "Allow Access from Anywhere" (for development) or add your IP
   - Click "Confirm"

5. **Get Connection String:**
   - Go to "Database" → "Connect"
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your database user password
   - Replace `<dbname>` with `mindmap`

6. **Add to `.env.local`:**
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mindmap?retryWrites=true&w=majority
   ```

### 3.3 Verify MongoDB Connection

The application will automatically create the necessary collections (`users` and `chains`) when you first run it. No manual table creation is needed!

## Step 4: Generate JWT Secret

Generate a secure random string for JWT token signing:

**Option A: Using Node.js**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Option B: Using OpenSSL**
```bash
openssl rand -hex 32
```

**Option C: Online Generator**
Visit [https://generate-secret.vercel.app/32](https://generate-secret.vercel.app/32)

Copy the generated secret and add to `.env.local`:
```
JWT_SECRET=your_generated_secret_here
```

## Step 5: API URL (Development)

For local development, keep:
```
NEXT_PUBLIC_API_URL=http://localhost:3000
```

For production, update to your deployed URL:
```
NEXT_PUBLIC_API_URL=https://your-domain.com
```

## Step 6: Verify Your Setup

Your `.env.local` file should look like this:

```env
# Gemini API
GEMINI_API_KEY=AIzaSy...your_actual_key

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/mindmap
# Or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mindmap?retryWrites=true&w=majority

# JWT Secret
JWT_SECRET=your_64_character_hex_string

# API URL
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## Step 7: Test the Setup

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open [http://localhost:3000](http://localhost:3000)

3. Try to sign up - if there are errors, check:
   - Browser console for frontend errors
   - Terminal for backend errors
   - MongoDB logs (check MongoDB service status)

## Troubleshooting

### Gemini API Errors
- Verify your API key is correct
- Check if you have API access enabled in Google AI Studio
- Ensure you're using the correct model name: `gemini-2.5-flash-preview-09-2025`

### MongoDB Errors
- Verify MongoDB is running (if using local installation)
- Check MONGODB_URI is correct in `.env.local`
- For MongoDB Atlas: Verify network access allows your IP
- Ensure database user has correct permissions
- Check MongoDB connection string format

### JWT Errors
- Ensure JWT_SECRET is set and not empty
- Use a strong, random secret (at least 32 characters)

### Connection Errors
- Check your internet connection
- Verify MongoDB connection string format
- Check MongoDB service status (if local) or MongoDB Atlas status

## Security Best Practices

1. **Never commit `.env.local`** - It's already in `.gitignore`
2. **Rotate secrets regularly** - Especially JWT_SECRET and MongoDB passwords
3. **Use strong passwords** for MongoDB database users
4. **Restrict network access** - Only allow specific IPs in MongoDB Atlas (production)
5. **Use environment variables** in production deployments
6. **Enable MongoDB authentication** even for local development

## Cost Estimation

### MongoDB Local
- **Free** - No cost for local installation

### MongoDB Atlas (Free Tier)
- **M0 Cluster**: Free forever
  - 512 MB storage
  - Shared RAM and vCPU
  - Perfect for development and small applications

### MongoDB Atlas (Paid)
- **M10+ Clusters**: Starting at ~$57/month
  - For production applications with higher traffic
  - Includes backups, monitoring, and support

For development and small applications, the free tier is sufficient.

## Next Steps

Once everything is set up:
1. Sign up for a new account at `/signup`
2. Create your first mindmap by asking a question
3. Explore the canvas by panning and zooming
4. Create child nodes by selecting a node and asking follow-up questions
