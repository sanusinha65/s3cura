# AI Mindmap Canvas

A spatial canvas application where AI conversations are represented as interconnected nodes on an infinite whiteboard-style interface. Built with Next.js, React Flow, Redux, and Gemini AI.

## Features

### Stage 1: The Spatial Canvas (MVP)
- **Infinite Canvas**: Miro-like infinite canvas with pan/zoom functionality
- **Query Bar**: Floating input at bottom center for submitting queries
- **Gemini Integration**: Uses Gemini 2.5 Flash Preview API for AI responses
- **Node System**: 
  - Top 30% displays query (truncated to 10 words)
  - Bottom 70% displays AI response (truncated to 40 words)
  - Markdown rendering support for responses
- **Chain Logic**: 
  - Selected node creates child nodes with connection lines
  - Clicking canvas background starts new chains
  - New chains appear below existing ones on Y-axis

### Stage 2: Persistence & Metadata
- **MongoDB Integration**: MongoDB for data persistence
- **Timestamping**: "Created At" timestamps displayed at chain start
- **Auto-save**: Chains automatically saved after node creation
- **State Restoration**: Page refresh reloads all chains from database

### Stage 3: Enterprise Readiness
- **JWT Authentication**: Secure user authentication with JWT tokens
- **Sign Up/Login Flow**: Minimal, aesthetic authentication UI
- **API Security**: Protected endpoints requiring authentication
- **Lazy Loading**: Viewport-based rendering for performance with 1000+ nodes

## Tech Stack

- **Framework**: Next.js 16.1.4 (App Router)
- **Language**: TypeScript
- **UI Library**: React 19.2.3
- **Canvas**: React Flow
- **State Management**: Redux Toolkit
- **Styling**: Tailwind CSS 4
- **AI**: Google Gemini 2.5 Flash Preview API
- **Database**: MongoDB (with Mongoose)
- **Authentication**: JWT (jsonwebtoken, bcryptjs)
- **Markdown**: react-markdown with remark-gfm

## Setup Instructions

### Prerequisites
- **Node.js** 18+ and npm (or yarn/pnpm)
- **MongoDB** (local installation or MongoDB Atlas account)
- **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/)

### Step 1: Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd s3cura

# Install dependencies
npm install
```

### Step 2: Environment Configuration

1. **Create environment file:**
   ```bash
   cp .env.example .env.local
   ```

2. **Configure environment variables** in `.env.local`:
   ```env
   # Gemini API Key (get from https://aistudio.google.com/)
   GEMINI_API_KEY=your_gemini_api_key_here

   # MongoDB Connection String
   # Local: mongodb://localhost:27017/mindmap
   # Atlas: mongodb+srv://username:password@cluster.mongodb.net/mindmap
   MONGODB_URI=your_mongodb_connection_string

   # JWT Secret (generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
   JWT_SECRET=your_64_character_hex_string

   # API URL (development)
   NEXT_PUBLIC_API_URL=http://localhost:3000
   ```

3. **Get your Gemini API Key:**
   - Visit [Google AI Studio](https://aistudio.google.com/)
   - Sign in and click "Get API Key"
   - Create a new API key and copy it to `GEMINI_API_KEY`

4. **Set up MongoDB:**
   - **Option A (Local)**: Install MongoDB locally and use `mongodb://localhost:27017/mindmap`
   - **Option B (Atlas)**: Create a free MongoDB Atlas account and get your connection string
   - See [SETUP.md](./SETUP.md) for detailed MongoDB setup instructions

5. **Generate JWT Secret:**
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Copy the output to `JWT_SECRET`

### Step 3: Run the Application

```bash
# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Step 4: Create Your First Account

1. Navigate to `/signup`
2. Create an account with your email and password
3. You'll be automatically logged in and redirected to the canvas
4. Start creating nodes by typing in the query bar!

### Detailed Setup Guide

For comprehensive setup instructions including troubleshooting, see **[SETUP.md](./SETUP.md)**.

## Architecture Decision Record (ADR)

### ADR-001: Canvas Library Selection

**Decision**: Use React Flow for the infinite canvas implementation.

**Context**: 
The application requires an infinite, interactive canvas where users can pan, zoom, and visualize interconnected nodes representing AI conversations. We needed a library that provides:
- Infinite canvas with pan/zoom capabilities
- Node-based rendering with custom components
- Edge/connection rendering between nodes
- Viewport management for performance
- React integration and TypeScript support

---

### ADR-002: State Management Selection

**Decision**: Use Redux Toolkit for application state management.

**Context**:
The application requires managing complex state including:
- Canvas nodes and edges (potentially 1000+ items)
- User authentication (token, user info)
- Chain metadata and relationships
- Viewport state
- UI state (selected nodes, loading states)

We needed a solution that provides:
- Predictable state updates
- TypeScript support
- Middleware for async operations (API calls)
- Persistence capabilities
- DevTools for debugging
- Scalability for enterprise use

---

## Video Demo

A video demonstration showcasing all three stages of the application is available:

**[📹 Video Demo - Google Drive](https://drive.google.com/drive/folders/17bSHnU0INRIOe4KJWsm1PrteapD_l_4l?usp=sharing)**

The demo covers:
1. **Stage 1**: Spatial canvas with node creation and connections
2. **Stage 2**: Persistence, timestamps, and auto-save functionality
3. **Stage 3**: Authentication, security, and lazy loading performance

## Project Structure

```
app/
  api/
    auth/          # Authentication endpoints
    chains/        # Chain CRUD endpoints
    gemini/        # Gemini API proxy
  components/
    Auth/          # Login, SignUp, AuthGuard
    Canvas/        # Main canvas component
    Nodes/         # QueryNode component
    QueryBar/      # Floating query input
  login/           # Login page
  signup/          # Sign up page
  page.tsx         # Main canvas page
lib/
  mongodb/         # MongoDB connection and models
  auth/            # JWT and password utilities
  gemini/          # Gemini API client
store/
  canvasSlice.ts   # Canvas state management
  authSlice.ts     # Auth state management
  store.ts         # Redux store configuration
  hooks.ts         # Typed Redux hooks
types/             # TypeScript type definitions
```

## Usage

1. **Sign Up**: Create a new account at `/signup`
2. **Login**: Sign in at `/login`
3. **Create Nodes**: Type a query in the floating query bar to create a new chain
4. **Create Child Nodes**: Click a node to select it, then submit a query to create a child node
5. **Start New Chain**: Click the canvas background to deselect, then submit a query
6. **Navigate**: Pan by clicking and dragging, zoom with scroll wheel

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## Environment Variables

See `.env.example` for all required environment variables.

## License

Private project for take-home challenge.
