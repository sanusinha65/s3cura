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

## Architecture Decisions

### Canvas Library: React Flow
**Rationale**: React Flow provides infinite canvas, pan/zoom, node connections, and excellent React integration. It's well-maintained and supports custom node rendering for our specific design requirements. The library handles viewport management and connection rendering efficiently.

### State Management: Redux Toolkit
**Rationale**: Redux Toolkit provides a robust, scalable solution for managing complex application state including canvas nodes, edges, chains, and authentication. It offers excellent TypeScript support, middleware for async operations, and persistence capabilities. While Zustand was initially considered, Redux Toolkit's ecosystem and tooling make it better suited for enterprise applications.

## Setup Instructions

### Quick Start

For detailed setup instructions, see **[SETUP.md](./SETUP.md)**.

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local installation or MongoDB Atlas account)
- Google Gemini API key

### Quick Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Then follow the detailed guide in [SETUP.md](./SETUP.md) to:
   - Get your Gemini API key
   - Set up MongoDB (local or Atlas)
   - Generate JWT secret

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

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
