# Components and APIs Documentation

This document provides a comprehensive overview of all components and API routes in the S3Cura application.

## Table of Contents

- [Components](#components)
  - [Auth Components](#auth-components)
  - [Canvas Components](#canvas-components)
  - [UI Components](#ui-components)
  - [Utility Components](#utility-components)
- [API Routes](#api-routes)
  - [Authentication APIs](#authentication-apis)
  - [Chain Management APIs](#chain-management-apis)
  - [AI Integration APIs](#ai-integration-apis)

---

## Components

### Auth Components

#### `AuthGuard.tsx`
**Location:** `components/Auth/AuthGuard.tsx`

**Purpose:** Protects routes by ensuring users are authenticated before accessing protected content.

**Functionality:**
- Checks authentication state from Redux store
- Restores authentication from localStorage on mount
- Redirects unauthenticated users to `/login`
- Shows a loading spinner while checking authentication status
- Prevents flash of unauthenticated content

**Props:**
- `children: React.ReactNode` - The content to render if authenticated

**Key Features:**
- Handles localStorage persistence
- Prevents multiple authentication checks
- Graceful loading states

---

#### `LoginForm.tsx`
**Location:** `components/Auth/LoginForm.tsx`

**Purpose:** Provides a user interface for user authentication/login.

**Functionality:**
- Email and password input fields
- Form validation
- Submits credentials to `/api/auth/login`
- Updates Redux auth state on successful login
- Redirects to home page after login
- Displays error messages for failed login attempts
- Links to signup page for new users

**State Management:**
- Uses Redux to store authentication token and user info
- Updates `authSlice` with token, userId, and email

**UI Features:**
- Loading states during authentication
- Responsive design
- Error message display

---

#### `SignUpForm.tsx`
**Location:** `components/Auth/SignUpForm.tsx`

**Purpose:** Provides a user interface for new user registration.

**Functionality:**
- Email, password, and confirm password fields
- Client-side validation:
  - Password must be at least 6 characters
  - Passwords must match
- Submits registration to `/api/auth/register`
- Updates Redux auth state on successful registration
- Redirects to home page after registration
- Links to login page for existing users

**State Management:**
- Uses Redux to store authentication token and user info
- Updates `authSlice` with token, userId, and email

**UI Features:**
- Loading states during registration
- Responsive design
- Error message display

---

### Canvas Components

#### `Canvas.tsx`
**Location:** `components/Canvas/Canvas.tsx`

**Purpose:** Main canvas component that renders the interactive node-based interface using ReactFlow.

**Functionality:**
- Renders all query nodes and edges on an infinite canvas
- Implements viewport-based lazy loading for performance
- Handles node selection and interaction
- Manages viewport state (pan, zoom)
- Integrates Timeline and UserMenu components
- Provides canvas controls (zoom, pan, minimap)

**Key Features:**

1. **Viewport-Based Lazy Loading:**
   - Only renders nodes visible in viewport (plus 500px buffer)
   - Calculates visibility based on zoom level and pan position
   - Always includes selected node even if outside viewport
   - Significantly improves performance with large node counts (1000+)

2. **Node Management:**
   - Syncs node changes with Redux store
   - Handles node selection/deselection
   - Manages node position updates
   - Filters edges to only show connections between visible nodes

3. **Viewport Controls:**
   - Zoom: 0.1x to 2x
   - Pan with mouse drag
   - Scroll to zoom
   - Pinch to zoom (touch devices)
   - Minimap for navigation

4. **Dark Mode:**
   - Automatically detects system preference
   - Updates colors based on dark/light mode
   - Themed background, edges, and controls

**Dependencies:**
- ReactFlow for canvas rendering
- Redux for state management
- QueryNode for node rendering
- Timeline for timeline visualization

---

#### `QueryNode.tsx`
**Location:** `components/Nodes/QueryNode.tsx`

**Purpose:** Individual node component that displays a query and its AI response.

**Design:**
- **Top 30%:** Query section with header background
  - Shows query text (truncated to 10 words + "...")
  - Displays creation timestamp
  - Triangular icons on left and right
- **Bottom 70%:** AI response section
  - Shows AI response (truncated to 40 words + "...")
  - Renders markdown content
  - Scrollable if content exceeds space

**Functionality:**
- Displays query and response with word-based truncation
- Shows creation timestamp in readable format
- Handles dark/light mode theming
- Visual selection state (blue border and background)
- Connection handles on all four sides (top, bottom, left, right)
- Memoized for performance optimization

**Props:**
- `data: QueryNodeData` - Contains query, response, createdAt, chainId
- `selected: boolean` - Whether the node is currently selected

**Visual States:**
- Default: White/black border, neutral background
- Selected: Blue border, blue-tinted background, shadow
- Dark mode: Inverted colors for all states

---

#### `QueryBar.tsx`
**Location:** `components/QueryBar/QueryBar.tsx`

**Purpose:** Input component for submitting queries to the AI and creating new nodes.

**Functionality:**
- Fixed position at bottom center of screen
- Text input for user queries
- Submit button to send query
- Handles two scenarios:
  1. **New Chain:** If no node is selected, starts a new conversation chain
  2. **Child Node:** If a node is selected, creates a follow-up node in the same chain
- Calls `/api/gemini` to get AI response
- Auto-saves chains to database after node creation
- Shows loading state during API call
- Button to deselect node and start new chain

**State Management:**
- Reads selected node ID from Redux
- Dispatches `createChildNode` or `startNewChain` actions
- Triggers auto-save via `saveChainToDB` thunk

**UI Features:**
- Dark mode support
- Responsive design
- Loading states
- Placeholder text changes based on selection state

---

#### `Timeline.tsx`
**Location:** `components/Timeline/Timeline.tsx`

**Purpose:** Visual timeline component that displays chronological markers for conversation chains.

**Functionality:**
- Renders a vertical timeline line on the left side of canvas
- Groups nodes by Y-position (same horizontal row = same timeline entry)
- Displays circular markers on timeline for each chain row
- Draws horizontal lines from timeline to nodes
- Shows formatted timestamps (date and time) next to markers
- Updates based on viewport position and zoom

**Visual Design:**
- Vertical line at X=150px
- Circular markers (6px radius) at node center Y positions
- Horizontal lines connecting markers to nodes
- Timestamp labels positioned to the right of markers
- Fixed-size elements that don't scale with zoom

**Data Processing:**
- Groups nodes within 50px Y-threshold into same row
- Uses earliest `createdAt` and leftmost X for each row
- Sorts entries chronologically

**Features:**
- Dark mode support
- Viewport-aware rendering
- SVG-based for crisp rendering at any zoom level

---

### UI Components

#### `UserMenu.tsx`
**Location:** `components/UserMenu/UserMenu.tsx`

**Purpose:** User account menu component with logout functionality.

**Functionality:**
- Displays user avatar with initials from email
- Dropdown menu on click
- Shows user email in dropdown
- Logout button that clears auth and redirects to login
- Closes dropdown when clicking outside

**UI Features:**
- Fixed position at top-right corner
- Circular avatar button
- Dropdown menu with user info
- Dark mode support
- Click-outside detection

---

#### `Loader.tsx`
**Location:** `components/Loader/Loader.tsx`

**Purpose:** Simple loading spinner component.

**Functionality:**
- Displays animated circular spinner
- Used during authentication checks and API calls
- Dark mode aware styling

**Visual Design:**
- 12x12 size spinner
- Animated border rotation
- Zinc color scheme (adapts to dark mode)

---

#### `MarkdownRenderer.tsx`
**Location:** `components/MarkdownRenderer.tsx`

**Purpose:** Renders markdown content with syntax highlighting support.

**Functionality:**
- Uses `react-markdown` for markdown parsing
- Supports GitHub Flavored Markdown (GFM) via `remark-gfm`
- Custom styling for code blocks
- Inline code styling with background
- Dark mode prose styling

**Props:**
- `content: string` - Markdown string to render

**Features:**
- Syntax highlighting for code blocks
- Inline code formatting
- Paragraph spacing
- Dark mode support via Tailwind prose classes

---

#### `ChainTimestamp.tsx`
**Location:** `components/ChainTimestamp.tsx`

**Purpose:** Displays relative timestamp for chain creation (e.g., "2 hours ago").

**Functionality:**
- Formats timestamps in relative format:
  - "Just now" (< 1 minute)
  - "X minutes ago" (< 1 hour)
  - "X hours ago" (< 24 hours)
  - "X days ago" (< 7 days)
  - Absolute date (7+ days)
- Positioned above chain nodes

**Props:**
- `createdAt: string` - ISO date string

---

### Utility Components

#### `ThemeScript.tsx`
**Location:** `components/ThemeScript/ThemeScript.tsx`

**Purpose:** Client-side script to apply theme on initial page load (prevents flash).

**Functionality:**
- Runs immediately on component mount
- Checks localStorage for saved theme preference
- Falls back to system preference if no saved theme
- Applies `dark` class to `document.documentElement`
- Prevents theme flash on page load

**Note:** This is a client-side only component that returns `null` (no visual output).

---

## API Routes

### Authentication APIs

#### `POST /api/auth/login`
**Location:** `app/api/auth/login/route.ts`

**Purpose:** Authenticates a user and returns a JWT token.

**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response (Success - 200):**
```json
{
  "token": "string",
  "userId": "string",
  "email": "string"
}
```

**Response (Error - 401):**
```json
{
  "error": "Invalid email or password"
}
```

**Response (Error - 400):**
```json
{
  "error": "Email and password are required"
}
```

**Response (Error - 503):**
```json
{
  "error": "Database connection failed...",
  "details": "SSL/TLS connection error..."
}
```

**Functionality:**
- Validates email and password are provided
- Verifies user credentials against MongoDB
- Generates JWT token with userId and email
- Returns token and user info
- Handles MongoDB connection errors gracefully

---

#### `POST /api/auth/register`
**Location:** `app/api/auth/register/route.ts`

**Purpose:** Creates a new user account and returns a JWT token.

**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response (Success - 200):**
```json
{
  "token": "string",
  "userId": "string",
  "email": "string"
}
```

**Response (Error - 400):**
```json
{
  "error": "Password must be at least 6 characters"
}
```

**Response (Error - 409):**
```json
{
  "error": "User already exists"
}
```

**Functionality:**
- Validates email and password are provided
- Validates password length (minimum 6 characters)
- Checks if user already exists
- Creates new user with hashed password
- Generates JWT token
- Returns token and user info

---

#### `GET /api/auth/verify`
**Location:** `app/api/auth/verify/route.ts`

**Purpose:** Verifies if a JWT token is valid.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (Success - 200):**
```json
{
  "valid": true,
  "userId": "string",
  "email": "string"
}
```

**Response (Error - 401):**
```json
{
  "error": "No token provided" | "Invalid token"
}
```

**Functionality:**
- Extracts token from Authorization header
- Verifies token signature and expiration
- Returns user info if valid
- Used for protected route validation

---

### Chain Management APIs

#### `GET /api/chains`
**Location:** `app/api/chains/route.ts`

**Purpose:** Retrieves all conversation chains for the authenticated user.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (Success - 200):**
```json
{
  "chains": [
    {
      "chainId": "string",
      "userId": "string",
      "nodes": [...],
      "createdAt": "string",
      "updatedAt": "string",
      "x": number,
      "y": number
    }
  ]
}
```

**Response (Error - 401):**
```json
{
  "error": "Unauthorized" | "Invalid token"
}
```

**Functionality:**
- Verifies authentication token
- Loads all chains for the user from MongoDB
- Returns array of chains with all associated nodes

---

#### `POST /api/chains`
**Location:** `app/api/chains/route.ts`

**Purpose:** Creates a new conversation chain.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "chainId": "string",
  "nodes": [...],
  "createdAt": "string",
  "x": number,
  "y": number
}
```

**Response (Success - 200):**
```json
{
  "chain": {
    "chainId": "string",
    "userId": "string",
    "nodes": [...],
    "createdAt": "string",
    "updatedAt": "string"
  }
}
```

**Functionality:**
- Verifies authentication token
- Sets userId from token payload
- Sets updatedAt timestamp
- Saves chain to MongoDB
- Returns saved chain

---

#### `GET /api/chains/[chainId]`
**Location:** `app/api/chains/[chainId]/route.ts`

**Purpose:** Retrieves a specific chain by ID.

**Headers:**
```
Authorization: Bearer <token>
```

**Path Parameters:**
- `chainId: string` - The ID of the chain to retrieve

**Response (Success - 200):**
```json
{
  "chain": {
    "chainId": "string",
    "userId": "string",
    "nodes": [...],
    "createdAt": "string",
    "updatedAt": "string"
  }
}
```

**Response (Error - 404):**
```json
{
  "error": "Chain not found"
}
```

**Functionality:**
- Verifies authentication token
- Retrieves chain from MongoDB
- Ensures chain belongs to authenticated user
- Returns chain data

---

#### `PUT /api/chains/[chainId]`
**Location:** `app/api/chains/[chainId]/route.ts`

**Purpose:** Updates an existing conversation chain.

**Headers:**
```
Authorization: Bearer <token>
```

**Path Parameters:**
- `chainId: string` - The ID of the chain to update

**Request Body:**
```json
{
  "nodes": [...],
  "x": number,
  "y": number
}
```

**Response (Success - 200):**
```json
{
  "chain": {
    "chainId": "string",
    "userId": "string",
    "nodes": [...],
    "createdAt": "string",
    "updatedAt": "string"
  }
}
```

**Functionality:**
- Verifies authentication token
- Updates chain in MongoDB
- Sets updatedAt timestamp
- Ensures chain belongs to authenticated user
- Returns updated chain

---

#### `DELETE /api/chains/[chainId]`
**Location:** `app/api/chains/[chainId]/route.ts`

**Purpose:** Deletes a conversation chain.

**Headers:**
```
Authorization: Bearer <token>
```

**Path Parameters:**
- `chainId: string` - The ID of the chain to delete

**Response (Success - 200):**
```json
{
  "success": true
}
```

**Functionality:**
- Verifies authentication token
- Deletes chain from MongoDB
- Ensures chain belongs to authenticated user
- Returns success confirmation

---

### AI Integration APIs

#### `POST /api/gemini`
**Location:** `app/api/gemini/route.ts`

**Purpose:** Generates an AI response using Google's Gemini API.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "query": "string"
}
```

**Response (Success - 200):**
```json
{
  "response": "string"
}
```

**Response (Error - 400):**
```json
{
  "error": "Query is required and must be a string"
}
```

**Response (Error - 401):**
```json
{
  "error": "Unauthorized"
}
```

**Functionality:**
- Requires authentication (uses `requireAuth` middleware)
- Validates query is provided and is a string
- Calls Gemini API to generate response
- Returns AI-generated response text
- Handles API errors gracefully

**Note:** This endpoint uses the Gemini client library to interact with Google's Gemini AI service.

---

## Hooks

### `useTheme.ts`
**Location:** `hooks/useTheme.ts`

**Purpose:** Custom React hook for managing theme state (light/dark mode).

**Returns:**
- `theme: "light" | "dark"` - Current theme
- `toggleTheme: () => void` - Function to toggle between themes
- `mounted: boolean` - Whether component has mounted (prevents hydration mismatch)

**Functionality:**
- Reads theme from localStorage on mount
- Falls back to system preference if no saved theme
- Applies theme class to `document.documentElement`
- Persists theme choice to localStorage
- Updates theme immediately on toggle

---

## Summary

This application is a conversation chain visualization tool that:

1. **Authenticates users** via JWT tokens stored in localStorage
2. **Manages conversation chains** stored in MongoDB
3. **Generates AI responses** using Google Gemini API
4. **Visualizes conversations** as interactive nodes on a canvas
5. **Implements performance optimizations** like viewport-based lazy loading
6. **Supports dark/light mode** throughout the UI

All components are built with React, TypeScript, Next.js, and styled with Tailwind CSS. State management is handled by Redux Toolkit, and the canvas visualization uses ReactFlow.
