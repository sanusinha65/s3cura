# Interview Walkthrough: AI Mindmap Canvas

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture Decisions](#architecture-decisions)
3. [Tech Stack & Rationale](#tech-stack--rationale)
4. [Component Architecture](#component-architecture)
5. [State Management](#state-management)
6. [API Design & Routes](#api-design--routes)
7. [Database Schema](#database-schema)
8. [Authentication Flow](#authentication-flow)
9. [Performance Optimizations](#performance-optimizations)
10. [Design Patterns Used](#design-patterns-used)
11. [Common Interview Questions](#common-interview-questions)

---

## Project Overview

### What is This Project?
An **AI-powered spatial canvas** application where conversations with AI (Gemini) are visualized as interconnected nodes on an infinite whiteboard-style interface, similar to Miro or Figma. Users can:
- Create conversation chains by asking questions
- Visualize AI responses as nodes
- Create follow-up questions by selecting nodes
- Pan and zoom across an infinite canvas
- Persist all conversations to MongoDB
- Authenticate with JWT tokens

### Project Stages
1. **Stage 1 (MVP)**: Basic canvas, node system, Gemini integration
2. **Stage 2**: Persistence, timestamps, auto-save
3. **Stage 3**: Authentication, security, lazy loading for performance

---

## Architecture Decisions

### 1. Why Next.js App Router?

**Decision**: Use Next.js 16.1.4 with App Router

**Rationale**:
- **Server Components**: Better performance with server-side rendering
- **API Routes**: Built-in API routes eliminate need for separate backend
- **File-based Routing**: Intuitive routing structure (`app/api/auth/login/route.ts`)
- **TypeScript Support**: First-class TypeScript support
- **Production Ready**: Optimized builds, image optimization, code splitting

**Trade-offs**:
- Learning curve for App Router vs Pages Router
- Some React patterns need adjustment (client components)

### 2. Why React Flow for Canvas?

**Decision**: Use ReactFlow library instead of custom SVG/canvas implementation

**Rationale**:
- **Battle-tested**: Production-ready library used by many companies
- **Performance**: Built-in optimizations for large node graphs
- **Features**: Pan, zoom, minimap, controls out of the box
- **Customizable**: Custom node types, edge styles, handles
- **TypeScript**: Full TypeScript support
- **Maintenance**: Active community and regular updates

**Alternatives Considered**:
- **Konva.js**: Lower-level, more control but more work
- **Custom SVG**: Full control but significant development time
- **D3.js**: Powerful but overkill for this use case

**Why React Flow Won**:
- Fastest path to MVP
- Handles viewport management automatically
- Easy to extend with custom nodes

### 3. Why Redux Toolkit?

**Decision**: Use Redux Toolkit for state management

**Rationale**:
- **Centralized State**: Canvas state (nodes, edges, chains) needs to be shared across components
- **Predictable Updates**: Redux pattern ensures consistent state updates
- **DevTools**: Excellent debugging with Redux DevTools
- **Middleware**: Easy async operations with thunks
- **TypeScript**: Strong TypeScript support
- **Scalability**: Can handle 1000+ nodes efficiently

**State Structure**:
```typescript
{
  canvas: {
    nodes: Node[],
    edges: Edge[],
    chains: Chain[],
    selectedNodeId: string | null,
    // ... counters and metadata
  },
  auth: {
    token: string | null,
    userId: string | null,
    email: string | null,
    isAuthenticated: boolean
  }
}
```

**Why Not Context API?**
- Context API causes re-renders for all consumers
- Redux provides better performance with selectors
- Better tooling and debugging

### 4. Why MongoDB?

**Decision**: Use MongoDB (instead of DynamoDB as suggested)

**Rationale**:
- **Flexible Schema**: Nodes and chains have varying structures
- **Nested Documents**: Chains contain arrays of nodes - perfect for MongoDB
- **Free Tier**: MongoDB Atlas M0 tier is free forever
- **Mongoose ODM**: Better TypeScript support than DynamoDB SDK
- **Local Development**: Can run MongoDB locally easily
- **Query Flexibility**: Easier to query nested structures

**Schema Design**:
```typescript
Chain {
  chainId: string,
  userId: string,
  nodes: Node[],
  createdAt: Date,
  updatedAt: Date,
  x: number,
  y: number
}
```

**Why Not DynamoDB?**
- More complex for nested structures
- Less flexible querying
- More expensive for small projects
- Harder local development

### 5. Why JWT Authentication?

**Decision**: JWT tokens stored in localStorage

**Rationale**:
- **Stateless**: No server-side session storage needed
- **Scalable**: Works across multiple servers
- **Simple**: Easy to implement with `jsonwebtoken` library
- **Secure**: Signed tokens prevent tampering
- **Standard**: Industry-standard authentication method

**Flow**:
1. User logs in → Server validates credentials
2. Server generates JWT with `userId` and `email`
3. Client stores token in localStorage
4. Client sends token in `Authorization: Bearer <token>` header
5. Server verifies token on protected routes

**Security Considerations**:
- Tokens expire (can add expiration)
- Tokens stored in localStorage (XSS risk, but acceptable for this app)
- HTTPS required in production
- Server validates token signature

---

## Tech Stack & Rationale

### Frontend
- **Next.js 16.1.4**: React framework with App Router
- **React 19.2.3**: UI library
- **TypeScript 5.9.3**: Type safety
- **Tailwind CSS 4**: Utility-first styling
- **ReactFlow 11.11.4**: Canvas library
- **Redux Toolkit 2.11.2**: State management

### Backend (API Routes)
- **Next.js API Routes**: Serverless functions
- **Mongoose 8.21.0**: MongoDB ODM
- **jsonwebtoken 9.0.3**: JWT authentication
- **bcryptjs 3.0.3**: Password hashing

### AI Integration
- **@google/generative-ai 0.24.1**: Gemini API client
- **Model**: `gemini-2.5-flash-preview-09-2025`

### Utilities
- **react-markdown 10.1.0**: Markdown rendering
- **remark-gfm 4.0.1**: GitHub Flavored Markdown support
- **uuid 13.0.0**: Unique ID generation

---

## Component Architecture

### Component Hierarchy

```
RootLayout
├── ThemeScript (prevents flash)
├── ReduxProvider
└── AuthGuard
    └── Home (page.tsx)
        ├── Canvas
        │   ├── ReactFlow
        │   │   ├── QueryNode (custom node type)
        │   │   └── Edges
        │   ├── Timeline (SVG overlay)
        │   └── UserMenu
        └── QueryBar (fixed position)
```

### Key Components Explained

#### 1. **Canvas.tsx** - Main Canvas Component

**Purpose**: Renders the infinite canvas with nodes and edges

**Key Features**:
- **Viewport-based Lazy Loading**: Only renders nodes visible in viewport + 500px buffer
- **Dark Mode Detection**: Listens to system preference
- **Node Selection**: Handles click events for node selection
- **Viewport Management**: Tracks pan/zoom state

**Performance Optimization**:
```typescript
const visibleNodes = useMemo(() => {
  // Calculate which nodes are in viewport
  // Only render those nodes
  // Always include selected node even if outside viewport
}, [allNodes, viewport, selectedNodeId]);
```

**Why This Matters**:
- With 1000+ nodes, rendering all would be slow
- Only renders ~20-50 nodes at a time
- Dramatically improves performance

#### 2. **QueryNode.tsx** - Custom Node Component

**Purpose**: Renders individual conversation nodes

**Design**:
- **Top 30%**: Query section (truncated to 10 words)
- **Bottom 70%**: AI response (truncated to 40 words)
- **Connection Handles**: Top, bottom, left, right for edges
- **Selection State**: Blue border when selected

**Props**:
```typescript
{
  data: {
    query: string,
    response: string,
    chainId: string,
    createdAt: string
  },
  selected: boolean
}
```

**Memoization**:
```typescript
export default memo(QueryNode);
```
- Prevents unnecessary re-renders
- Only re-renders when props change

#### 3. **QueryBar.tsx** - Input Component

**Purpose**: Floating input bar for submitting queries

**Logic**:
- If node selected → Create child node
- If no node selected → Start new chain
- Calls `/api/gemini` for AI response
- Auto-saves chain after creation

**State Management**:
- Reads `selectedNodeId` from Redux
- Dispatches `createChildNode` or `startNewChain`
- Triggers `saveChainToDB` thunk

#### 4. **Timeline.tsx** - Timeline Visualization

**Purpose**: Shows chronological markers for chains

**Implementation**:
- SVG overlay on canvas
- Groups nodes by Y-position (same row = same timeline entry)
- Draws vertical line at X=150px
- Shows timestamps next to markers

**Algorithm**:
1. Group nodes within 50px Y-threshold
2. Use earliest `createdAt` for timestamp
3. Use leftmost X for marker position
4. Draw horizontal lines from timeline to nodes

#### 5. **AuthGuard.tsx** - Route Protection

**Purpose**: Protects routes requiring authentication

**Flow**:
1. Check Redux store for auth state
2. Restore from localStorage on mount
3. If not authenticated → Redirect to `/login`
4. Show loading spinner during check

**Implementation**:
```typescript
useEffect(() => {
  const token = localStorage.getItem('token');
  if (token) {
    dispatch(setAuth({ token, ... }));
  } else {
    router.push('/login');
  }
}, []);
```

#### 6. **LoginForm.tsx** & **SignUpForm.tsx**

**Purpose**: Authentication UI

**Features**:
- Form validation
- Error handling
- Loading states
- Redirects on success
- Updates Redux state

**API Calls**:
- `POST /api/auth/login`
- `POST /api/auth/register`

---

## State Management

### Redux Store Structure

```typescript
{
  canvas: {
    nodes: Node[],           // All nodes on canvas
    edges: Edge[],           // Connections between nodes
    chains: Chain[],         // Conversation chains
    selectedNodeId: string | null,
    latestChainY: number,    // Y position for next chain
    chainStartX: number,     // X position for chain start
    nodeIdCounter: number,   // Counter for node IDs
    chainIdCounter: number  // Counter for chain IDs
  },
  auth: {
    token: string | null,
    userId: string | null,
    email: string | null,
    isAuthenticated: boolean
  }
}
```

### Key Redux Actions

#### Canvas Actions

**`startNewChain({ query, response })`**:
- Creates new chain with first node
- Positions at `latestChainY + CHAIN_SPACING`
- Increments `chainIdCounter`

**`createChildNode({ parentNodeId, query, response })`**:
- Finds parent node
- Calculates position (right of rightmost node in chain)
- Creates edge from parent to new node
- Updates chain in `state.chains`

**`loadChainsFromDB(chains)`**:
- Loads chains from database
- Deduplicates chains and nodes
- Sorts by creation time
- Reconstructs edges
- Updates counters

**`selectNode(nodeId)`** / **`deselectNode()`**:
- Updates `selectedNodeId`
- Used by QueryBar to determine action

#### Auth Actions

**`setAuth({ token, userId, email })`**:
- Updates auth state
- Persists to localStorage

**`clearAuth()`**:
- Clears auth state
- Removes from localStorage
- Redirects to login

### Redux Thunks

**`saveChainToDB(chainId)`**:
- Async action to save chain
- Calls `PUT /api/chains/[chainId]`
- Handles errors

**Why Thunks?**:
- Handle async operations
- Can dispatch multiple actions
- Better error handling

---

## API Design & Routes

### API Route Structure

```
app/api/
├── auth/
│   ├── login/route.ts      POST - Authenticate user
│   ├── register/route.ts   POST - Create user
│   └── verify/route.ts      GET  - Verify token
├── chains/
│   ├── route.ts            GET/POST - List/Create chains
│   └── [chainId]/route.ts  GET/PUT/DELETE - Chain operations
└── gemini/
    └── route.ts            POST - Get AI response
```

### Authentication APIs

#### `POST /api/auth/login`

**Request**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200)**:
```json
{
  "token": "eyJhbGc...",
  "userId": "user123",
  "email": "user@example.com"
}
```

**Flow**:
1. Validate email/password provided
2. Find user in MongoDB
3. Compare password hash with `bcrypt.compare()`
4. Generate JWT with `userId` and `email`
5. Return token and user info

**Error Handling**:
- 400: Missing email/password
- 401: Invalid credentials
- 503: Database connection error

#### `POST /api/auth/register`

**Request**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200)**:
```json
{
  "token": "eyJhbGc...",
  "userId": "user123",
  "email": "user@example.com"
}
```

**Flow**:
1. Validate email/password
2. Check password length (min 6 chars)
3. Check if user exists
4. Hash password with `bcrypt.hash()`
5. Create user in MongoDB
6. Generate JWT
7. Return token and user info

**Error Handling**:
- 400: Invalid input or password too short
- 409: User already exists

#### `GET /api/auth/verify`

**Headers**:
```
Authorization: Bearer <token>
```

**Response (200)**:
```json
{
  "valid": true,
  "userId": "user123",
  "email": "user@example.com"
}
```

**Flow**:
1. Extract token from Authorization header
2. Verify token signature with `jwt.verify()`
3. Check expiration
4. Return user info if valid

### Chain Management APIs

#### `GET /api/chains`

**Headers**:
```
Authorization: Bearer <token>
```

**Response (200)**:
```json
{
  "chains": [
    {
      "chainId": "chain-1",
      "userId": "user123",
      "nodes": [...],
      "createdAt": "2025-01-29T...",
      "updatedAt": "2025-01-29T...",
      "x": 250,
      "y": 400
    }
  ]
}
```

**Flow**:
1. Verify authentication token
2. Extract `userId` from token
3. Query MongoDB: `Chain.find({ userId })`
4. Return all chains for user

**Performance**:
- Index on `userId` for fast queries
- Returns all chains (could paginate if needed)

#### `POST /api/chains`

**Headers**:
```
Authorization: Bearer <token>
```

**Request**:
```json
{
  "chainId": "chain-1",
  "nodes": [...],
  "createdAt": "2025-01-29T...",
  "x": 250,
  "y": 400
}
```

**Flow**:
1. Verify authentication
2. Set `userId` from token
3. Set `updatedAt` timestamp
4. Save to MongoDB
5. Return saved chain

#### `PUT /api/chains/[chainId]`

**Purpose**: Update existing chain

**Flow**:
1. Verify authentication
2. Find chain by `chainId` and `userId`
3. Update nodes, x, y positions
4. Update `updatedAt` timestamp
5. Save to MongoDB
6. Return updated chain

**Use Case**: Auto-save after node creation

#### `DELETE /api/chains/[chainId]`

**Purpose**: Delete chain

**Flow**:
1. Verify authentication
2. Find chain by `chainId` and `userId`
3. Delete from MongoDB
4. Return success

### AI Integration API

#### `POST /api/gemini`

**Headers**:
```
Authorization: Bearer <token>
```

**Request**:
```json
{
  "query": "What is React?"
}
```

**Response (200)**:
```json
{
  "response": "React is a JavaScript library..."
}
```

**Flow**:
1. Verify authentication (via `requireAuth` middleware)
2. Validate query is provided
3. Initialize Gemini client
4. Call Gemini API with query
5. Return AI response

**Implementation**:
```typescript
const model = genAI.getGenerativeModel({ 
  model: "gemini-2.5-flash-preview-09-2025" 
});
const result = await model.generateContent(query);
const response = result.response.text();
```

**Error Handling**:
- 400: Missing query
- 401: Unauthorized
- 500: Gemini API error

---

## Database Schema

### MongoDB Collections

#### Users Collection

```typescript
{
  _id: ObjectId,
  email: string (unique, indexed),
  password: string (hashed),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:
- `email`: Unique index for fast lookups

**Password Security**:
- Hashed with `bcryptjs`
- Salt rounds: 10
- Never stored in plain text

#### Chains Collection

```typescript
{
  _id: ObjectId,
  chainId: string (indexed),
  userId: string (indexed),
  nodes: [
    {
      id: string,
      type: "queryNode",
      position: { x: number, y: number },
      data: {
        query: string,
        response: string,
        chainId: string,
        createdAt: string (ISO)
      }
    }
  ],
  createdAt: Date,
  updatedAt: Date,
  x: number,
  y: number
}
```

**Indexes**:
- `userId`: For fast user queries
- `chainId`: For fast chain lookups
- Compound index: `{ userId: 1, chainId: 1 }`

**Why This Schema?**:
- **Nested Documents**: Nodes stored within chain document
- **Single Query**: Get all nodes with one query
- **Atomic Updates**: Update entire chain atomically
- **Position Persistence**: Store x, y for canvas restoration

**Trade-offs**:
- **Pros**: Fast reads, atomic updates, simple queries
- **Cons**: Document size limit (16MB), but chains won't exceed this

---

## Authentication Flow

### Complete Authentication Flow

#### 1. Registration Flow

```
User → SignUpForm → POST /api/auth/register
  ↓
Server validates input
  ↓
Check if user exists
  ↓
Hash password (bcrypt)
  ↓
Create user in MongoDB
  ↓
Generate JWT token
  ↓
Return token + user info
  ↓
SignUpForm → Redux dispatch(setAuth)
  ↓
Store token in localStorage
  ↓
Redirect to home page
```

#### 2. Login Flow

```
User → LoginForm → POST /api/auth/login
  ↓
Server validates credentials
  ↓
Find user in MongoDB
  ↓
Compare password hash
  ↓
Generate JWT token
  ↓
Return token + user info
  ↓
LoginForm → Redux dispatch(setAuth)
  ↓
Store token in localStorage
  ↓
Redirect to home page
```

#### 3. Protected Route Flow

```
User navigates to protected route
  ↓
AuthGuard component mounts
  ↓
Check Redux store for auth state
  ↓
If no token → Check localStorage
  ↓
If still no token → Redirect to /login
  ↓
If token exists → Verify token
  ↓
If valid → Render protected content
  ↓
If invalid → Clear auth → Redirect to /login
```

#### 4. API Request Flow

```
Component makes API request
  ↓
Get token from Redux store or localStorage
  ↓
Add Authorization header: Bearer <token>
  ↓
API route receives request
  ↓
Extract token from header
  ↓
Verify token with jwt.verify()
  ↓
Extract userId from token payload
  ↓
Process request with userId
  ↓
Return response
```

### JWT Token Structure

**Payload**:
```json
{
  "userId": "user123",
  "email": "user@example.com",
  "iat": 1234567890,
  "exp": 1234654290  // Optional expiration
}
```

**Signature**: Signed with `JWT_SECRET` from environment variables

**Storage**: localStorage (client-side)

**Security**:
- Tokens are signed, not encrypted
- Cannot be tampered with without secret
- Should use HTTPS in production
- Can add expiration for extra security

---

## Performance Optimizations

### 1. Viewport-Based Lazy Loading

**Problem**: Rendering 1000+ nodes causes performance issues

**Solution**: Only render nodes visible in viewport

**Implementation**:
```typescript
const visibleNodes = useMemo(() => {
  return allNodes.filter(node => {
    const nodeX = node.position.x;
    const nodeY = node.position.y;
    const nodeWidth = NODE_WIDTH;
    const nodeHeight = NODE_HEIGHT;
    
    // Calculate viewport bounds with buffer
    const viewportLeft = (viewport.x * -1) / viewport.zoom - VIEWPORT_BUFFER;
    const viewportRight = viewportLeft + (window.innerWidth / viewport.zoom) + VIEWPORT_BUFFER * 2;
    const viewportTop = (viewport.y * -1) / viewport.zoom - VIEWPORT_BUFFER;
    const viewportBottom = viewportTop + (window.innerHeight / viewport.zoom) + VIEWPORT_BUFFER * 2;
    
    // Check if node is in viewport
    return (
      nodeX + nodeWidth >= viewportLeft &&
      nodeX <= viewportRight &&
      nodeY + nodeHeight >= viewportTop &&
      nodeY <= viewportBottom
    );
  });
}, [allNodes, viewport]);
```

**Benefits**:
- Renders ~20-50 nodes instead of 1000+
- Smooth pan/zoom even with large datasets
- 500px buffer prevents flickering

**Edge Cases**:
- Always includes selected node (even if outside viewport)
- Buffer ensures smooth scrolling

### 2. React.memo for QueryNode

**Problem**: Re-rendering all nodes on state change

**Solution**: Memoize QueryNode component

**Implementation**:
```typescript
export default memo(QueryNode);
```

**Benefits**:
- Only re-renders when props change
- Prevents unnecessary renders
- Improves performance with many nodes

### 3. useMemo for Expensive Calculations

**Problem**: Recalculating visible nodes on every render

**Solution**: Memoize calculations

**Implementation**:
```typescript
const visibleNodes = useMemo(() => {
  // Expensive calculation
}, [dependencies]);
```

**Benefits**:
- Only recalculates when dependencies change
- Prevents unnecessary work

### 4. MongoDB Connection Caching

**Problem**: Creating new MongoDB connection on every API call

**Solution**: Cache connection globally

**Implementation**:
```typescript
let cached: MongooseCache = global.mongoose || { conn: null, promise: null };

async function connectDB() {
  if (cached.conn) {
    return cached.conn; // Reuse existing connection
  }
  // Create new connection only if needed
}
```

**Benefits**:
- Reuses connection across requests
- Faster API responses
- Prevents connection pool exhaustion

### 5. Edge Filtering

**Problem**: Rendering edges for nodes outside viewport

**Solution**: Only render edges between visible nodes

**Implementation**:
```typescript
const visibleEdges = useMemo(() => {
  const visibleNodeIds = new Set(visibleNodes.map(n => n.id));
  return allEdges.filter(edge => 
    visibleNodeIds.has(edge.source) && 
    visibleNodeIds.has(edge.target)
  );
}, [allEdges, visibleNodes]);
```

**Benefits**:
- Fewer DOM elements to render
- Faster rendering

### 6. Deduplication on Load

**Problem**: Duplicate chains/nodes from database

**Solution**: Deduplicate in Redux reducer

**Implementation**:
```typescript
const chainMap = new Map();
chains.forEach(chain => {
  if (!chainMap.has(chain.chainId)) {
    chainMap.set(chain.chainId, chain);
  }
});
```

**Benefits**:
- Prevents duplicate rendering
- Ensures data consistency

---

## Design Patterns Used

### 1. Redux Pattern (Flux Architecture)

**Purpose**: Centralized state management

**Implementation**:
- Actions → Reducers → Store → Components
- Unidirectional data flow
- Predictable state updates

**Benefits**:
- Single source of truth
- Time-travel debugging
- Easy to test

### 2. Container/Presentational Pattern

**Purpose**: Separation of concerns

**Implementation**:
- **Containers**: `Home`, `Canvas` (connect to Redux)
- **Presentational**: `QueryNode`, `Timeline` (receive props)

**Benefits**:
- Reusable components
- Easier testing
- Clear separation

### 3. Higher-Order Component (HOC)

**Purpose**: Route protection

**Implementation**:
```typescript
<AuthGuard>
  <ProtectedContent />
</AuthGuard>
```

**Benefits**:
- Reusable authentication logic
- Clean component tree

### 4. Custom Hooks Pattern

**Purpose**: Reusable logic

**Implementation**:
- `useTheme`: Theme management
- `useAppSelector`, `useAppDispatch`: Typed Redux hooks

**Benefits**:
- Code reuse
- Easier testing
- Cleaner components

### 5. Middleware Pattern

**Purpose**: Request authentication

**Implementation**:
```typescript
export async function requireAuth(req: Request) {
  const token = extractToken(req);
  const decoded = jwt.verify(token, JWT_SECRET);
  return decoded;
}
```

**Benefits**:
- Reusable authentication logic
- Clean API routes
- Consistent error handling

### 6. Factory Pattern

**Purpose**: Node creation

**Implementation**:
```typescript
function createNode(id, query, response, chainId, position) {
  return {
    id,
    type: "queryNode",
    position,
    data: { query, response, chainId, createdAt }
  };
}
```

**Benefits**:
- Consistent node structure
- Easy to modify
- Type safety

---

## Common Interview Questions

### Q1: Why did you choose React Flow over building a custom canvas?

**Answer**:
I chose React Flow because:
1. **Time to Market**: Building a custom canvas would take weeks. React Flow provides pan, zoom, minimap, and node management out of the box.
2. **Performance**: React Flow is optimized for large graphs with built-in viewport culling and virtualization.
3. **Maintenance**: Active community, regular updates, and bug fixes.
4. **Features**: Custom node types, edge styles, handles - everything needed for this project.
5. **TypeScript Support**: Full TypeScript support for type safety.

**Trade-off**: Less control over internals, but the flexibility is sufficient for this use case.

### Q2: How does the lazy loading work?

**Answer**:
Lazy loading is viewport-based:

1. **Calculate Viewport Bounds**: Based on pan (x, y) and zoom level
2. **Add Buffer Zone**: 500px buffer to prevent flickering during scroll
3. **Filter Nodes**: Only include nodes whose bounding box intersects viewport
4. **Always Include Selected**: Selected node always rendered (even if outside viewport)
5. **Filter Edges**: Only render edges between visible nodes

**Performance Impact**:
- Without lazy loading: 1000 nodes = slow rendering
- With lazy loading: ~20-50 nodes = smooth 60fps

**Implementation**: Uses `useMemo` to recalculate only when viewport or nodes change.

### Q3: How do you handle authentication?

**Answer**:
JWT-based authentication:

1. **Registration/Login**: User submits credentials → Server validates → Returns JWT token
2. **Token Storage**: Token stored in localStorage (client-side)
3. **Protected Routes**: `AuthGuard` component checks token → Redirects if missing
4. **API Requests**: Token sent in `Authorization: Bearer <token>` header
5. **Server Verification**: API routes verify token signature → Extract userId

**Security Considerations**:
- Tokens signed with secret (cannot be tampered)
- HTTPS required in production
- Can add expiration for extra security
- localStorage has XSS risk, but acceptable for this app

**Why JWT?**:
- Stateless (no server-side sessions)
- Scalable (works across multiple servers)
- Standard approach
- Simple implementation

### Q4: How does the chain/node positioning work?

**Answer**:
Positioning algorithm:

**New Chain**:
- X: Fixed at `FIRST_NODE_X` (250px)
- Y: `latestChainY + CHAIN_SPACING` (300px spacing)
- Updates `latestChainY` for next chain

**Child Node**:
- X: Right of rightmost node in chain + `NODE_SPACING` (300px)
- Y: Same as parent node (horizontal chain)
- Finds rightmost node by comparing X positions

**Persistence**:
- Positions saved to MongoDB (`x`, `y` fields)
- On load: Uses saved positions if available
- Fallback: Calculates positions if missing

**Why This Approach?**:
- Predictable layout
- Easy to understand
- Preserves user's manual positioning

### Q5: How do you prevent duplicate nodes/chains?

**Answer**:
Multiple layers of deduplication:

1. **Database Level**: Unique indexes on `chainId` and `email`
2. **API Level**: Check for existing chain before creating
3. **Redux Level**: Use `Map` to deduplicate on load
   ```typescript
   const chainMap = new Map();
   chains.forEach(chain => {
     if (!chainMap.has(chain.chainId)) {
       chainMap.set(chain.chainId, chain);
     }
   });
   ```
4. **Node Level**: Check for duplicate queries in same chain before creating

**Why Multiple Layers?**:
- Defense in depth
- Handles edge cases
- Prevents UI bugs

### Q6: How does the auto-save work?

**Answer**:
Auto-save flow:

1. **Node Creation**: User creates node → Redux updates state
2. **Thunk Trigger**: `saveChainToDB` thunk dispatched
3. **API Call**: `PUT /api/chains/[chainId]` with updated chain
4. **Database Update**: MongoDB updates chain document
5. **Success**: Chain persisted

**When Does It Save?**:
- After creating new node
- After creating child node
- Not on every keystroke (would be too frequent)

**Error Handling**:
- Shows error message if save fails
- Retry logic could be added
- User can continue working even if save fails

### Q7: Why MongoDB instead of DynamoDB?

**Answer**:
Chose MongoDB because:

1. **Schema Flexibility**: Chains have nested nodes - MongoDB handles this naturally
2. **Query Flexibility**: Easier to query nested structures
3. **Free Tier**: MongoDB Atlas M0 is free forever
4. **Local Development**: Can run MongoDB locally easily
5. **Mongoose ODM**: Better TypeScript support than DynamoDB SDK
6. **Familiarity**: More experience with MongoDB

**Trade-offs**:
- DynamoDB might be better for massive scale
- But MongoDB is sufficient for this use case
- Easier to develop and maintain

### Q8: How do you handle errors?

**Answer**:
Error handling at multiple levels:

**API Routes**:
- Try-catch blocks
- Return appropriate HTTP status codes
- Error messages in response body

**Frontend**:
- Try-catch in async functions
- Error messages displayed to user
- Fallback UI states

**Database**:
- Connection error handling
- Retry logic for transient errors
- Graceful degradation

**Example**:
```typescript
try {
  const response = await fetch('/api/chains');
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message);
  }
} catch (error) {
  console.error('Error:', error);
  // Show error message to user
}
```

### Q9: How would you scale this to 10,000 nodes?

**Answer**:
Scaling strategies:

1. **Pagination**: Load chains in pages (e.g., 50 chains at a time)
2. **Virtual Scrolling**: Only load nodes for visible chains
3. **Server-Side Filtering**: Filter chains by date/query on server
4. **Caching**: Cache frequently accessed chains in Redis
5. **CDN**: Serve static assets from CDN
6. **Database Indexing**: Ensure proper indexes on `userId`, `chainId`, `createdAt`
7. **Lazy Loading**: Already implemented - works well
8. **Web Workers**: Move heavy calculations to web workers

**Current Architecture**:
- Already handles 1000+ nodes well with lazy loading
- Would need pagination for 10,000+ nodes
- Database indexes are critical

### Q10: What would you improve if you had more time?

**Answer**:
Improvements I'd make:

1. **Real-time Collaboration**: WebSocket support for multiple users
2. **Search Functionality**: Search nodes/chains by query text
3. **Export/Import**: Export canvas as JSON/image
4. **Undo/Redo**: History management for canvas operations
5. **Node Editing**: Edit existing node queries/responses
6. **Better Error Handling**: Retry logic, better error messages
7. **Loading States**: Skeleton loaders, progress indicators
8. **Accessibility**: ARIA labels, keyboard navigation
9. **Testing**: Unit tests, integration tests, E2E tests
10. **Performance Monitoring**: Track render times, API response times

**Priority**:
- Search (high user value)
- Export/Import (high user value)
- Testing (code quality)
- Real-time collaboration (advanced feature)

---

## Technical Deep Dive

### Node Creation Flow

```
User types query → QueryBar
  ↓
Check if node selected
  ↓
If selected → createChildNode()
  ↓
If not → startNewChain()
  ↓
Call /api/gemini with query
  ↓
Get AI response
  ↓
Redux action dispatched
  ↓
Node created in state
  ↓
Edge created (if child node)
  ↓
Chain updated in state
  ↓
Auto-save triggered
  ↓
PUT /api/chains/[chainId]
  ↓
MongoDB updated
  ↓
UI updates
```

### Chain Loading Flow

```
User logs in → Home component mounts
  ↓
useEffect triggers loadChainsFromAPI()
  ↓
GET /api/chains with Authorization header
  ↓
Server verifies token
  ↓
Query MongoDB: Chain.find({ userId })
  ↓
Return chains array
  ↓
Deduplicate chains by chainId
  ↓
Redux dispatch(loadChainsFromDB(chains))
  ↓
Reducer processes chains:
  - Deduplicate nodes
  - Sort by creation time
  - Reconstruct edges
  - Calculate positions
  ↓
State updated
  ↓
Canvas renders nodes
```

### Edge Creation Logic

**When Creating Child Node**:
1. Find parent node
2. Create edge from parent's `source-right` handle
3. To child's `target-left` handle
4. Edge ID: `edge-${parentId}-${childId}`
5. Check if edge already exists (prevent duplicates)

**When Loading from DB**:
1. Sort nodes by creation time
2. For each node (after first):
   - Find rightmost node on same Y line
   - Create edge from rightmost to current
   - Only if within 50px Y threshold

**Why This Approach?**:
- Maintains horizontal chain structure
- Handles edge cases (nodes at different Y positions)
- Prevents duplicate edges

---

## Testing Lazy Loading with 1000 Nodes

### How to Verify Lazy Loading Works

**Quick Test**:
1. Open browser console (F12)
2. Run the test data generator (see `LAZY_LOADING_TEST_GUIDE.md`)
3. Create 1000 test nodes (50 chains × 20 nodes)
4. Refresh page
5. Check console logs for lazy loading stats

**What to Look For**:
- Console shows: "Total Nodes: 1000 → Visible Nodes: ~25"
- Performance Monitor shows: 2-5% efficiency (most nodes hidden)
- Browser DevTools Elements: Only ~20-50 `.react-flow__node` elements in DOM
- Smooth panning/zooming performance

**Performance Monitor**:
- Add `?debug=true` to URL to enable debug panel
- Shows real-time stats:
  - Total nodes vs visible nodes
  - Efficiency percentage
  - Render time
  - Edge counts

**Expected Results**:
- With 1000 nodes: Only 20-50 rendered at once
- Efficiency: 2-5% (95-98% of nodes not rendered)
- Render time: < 16ms (smooth 60fps)
- Memory: Low (only visible nodes in DOM)

See `LAZY_LOADING_TEST_GUIDE.md` for detailed testing instructions.

---

## Conclusion

This project demonstrates:

1. **Full-Stack Development**: Next.js API routes + MongoDB
2. **State Management**: Redux Toolkit for complex state
3. **Performance**: Lazy loading for scalability
4. **Authentication**: JWT-based security
5. **AI Integration**: Gemini API integration
6. **UI/UX**: Modern, responsive interface
7. **Type Safety**: TypeScript throughout
8. **Code Quality**: Clean architecture, reusable components

**Key Strengths**:
- Scalable architecture
- Performance optimizations
- Clean code structure
- Production-ready patterns

**Areas for Growth**:
- More comprehensive testing
- Real-time features
- Advanced search
- Better error handling

This architecture can scale from MVP to production with proper optimizations and testing.
