# Frontend - Next.js Todo App

Modern Next.js frontend for TaskFlow with beautiful UI and AI chat integration.

## Features

- Modern glassmorphism UI design
- Dark mode with animated background
- Drag & drop task reordering
- Inline task editing
- Priority levels and categories
- Due date tracking
- AI chat assistant
- Responsive design
- Smooth animations with Framer Motion

## Setup

### 1. Install Dependencies

\`\`\`bash
npm install
\`\`\`

### 2. Configure Environment

\`\`\`bash
cp .env.example .env
\`\`\`

Edit `.env` with your Stack Auth credentials.

### 3. Run Development Server

\`\`\`bash
npm run dev
\`\`\`

App runs on: **http://localhost:3000**

## Tech Stack

- **Next.js 15** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Framer Motion** - Animations
- **@dnd-kit** - Drag and drop
- **Stack Auth** - Authentication
- **date-fns** - Date formatting

## Pages

### Main Page (`/`)
- Task list with filters
- Create new tasks
- Edit/delete tasks
- Drag & drop reordering
- Category filtering
- Priority badges
- Due date indicators

### Chat Page (`/chat`)
- AI assistant interface
- Natural language task management
- Conversation history
- Real-time responses

## Components

### AnimatedBackground
Animated gradient background with floating orbs.

### SortableTaskItem
Draggable task item with:
- Checkbox for completion
- Inline editing
- Priority badge
- Category tag
- Due date indicator
- Delete button

## Authentication

Uses Stack Auth for user authentication:
- Email/password sign up
- Email/password sign in
- JWT token management
- Protected routes

## API Integration

Connects to FastAPI backend at `http://localhost:8000/api/`

### Endpoints Used
- `GET /api/{user_id}/tasks` - Fetch tasks
- `POST /api/{user_id}/tasks` - Create task
- `PUT /api/{user_id}/tasks/{task_id}` - Update task
- `DELETE /api/{user_id}/tasks/{task_id}` - Delete task
- `PATCH /api/{user_id}/tasks/{task_id}/complete` - Toggle completion
- `PATCH /api/{user_id}/tasks/reorder` - Update task order
- `POST /api/{user_id}/chat` - Send chat message

## Styling

### Custom CSS Classes
- `.glass-card` - Glassmorphism effect
- `.btn-gradient` - Gradient button
- `.input-glow` - Input focus glow
- `.custom-checkbox` - Styled checkbox

### Color Palette
- Primary: Purple to Indigo gradient
- Background: Dark with gradient overlay
- Glass: Semi-transparent white with blur

## Development

### Build for Production

\`\`\`bash
npm run build
\`\`\`

### Start Production Server

\`\`\`bash
npm start
\`\`\`

### Lint Code

\`\`\`bash
npm run lint
\`\`\`

## Environment Variables

See `.env.example` for required variables.
