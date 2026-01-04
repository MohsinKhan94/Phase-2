# Backend - FastAPI Todo API

FastAPI backend for TaskFlow with AI chat integration using Ollama.

## Features

- RESTful API for task management
- JWT authentication with Better Auth
- PostgreSQL/SQLite database support
- AI chat endpoint with local LLM (Ollama)
- Function calling for task operations
- CORS enabled for frontend integration

## Setup

### 1. Create Virtual Environment

\`\`\`bash
python -m venv venv
source venv/bin/activate  # Windows: venv\\Scripts\\activate
\`\`\`

### 2. Install Dependencies

\`\`\`bash
pip install -r requirements.txt
\`\`\`

### 3. Configure Environment

\`\`\`bash
cp .env.example .env
\`\`\`

Edit `.env` with your configuration.

### 4. Run Server

\`\`\`bash
uvicorn app.main:app --reload
\`\`\`

Server runs on: **http://localhost:8000**

## API Endpoints

### Tasks

- `GET /api/{user_id}/tasks` - List all tasks
- `POST /api/{user_id}/tasks` - Create task
- `GET /api/{user_id}/tasks/{task_id}` - Get task
- `PUT /api/{user_id}/tasks/{task_id}` - Update task
- `DELETE /api/{user_id}/tasks/{task_id}` - Delete task
- `PATCH /api/{user_id}/tasks/{task_id}/complete` - Toggle completion
- `PATCH /api/{user_id}/tasks/reorder` - Reorder tasks

### AI Chat

- `POST /api/{user_id}/chat` - Send chat message

## Database Models

### Task
- `id`: Integer (Primary Key)
- `title`: String
- `description`: String (Optional)
- `completed`: Boolean
- `owner_id`: String
- `priority`: String (high/medium/low)
- `category`: String (Optional)
- `category_color`: String (Optional)
- `due_date`: DateTime (Optional)
- `order`: Integer

### Conversation
- `id`: Integer (Primary Key)
- `user_id`: String
- `created_at`: DateTime
- `updated_at`: DateTime

### Message
- `id`: Integer (Primary Key)
- `conversation_id`: Integer (Foreign Key)
- `user_id`: String
- `role`: String (user/assistant)
- `content`: String
- `created_at`: DateTime

## Ollama Integration

The backend uses Ollama for local LLM inference:

### Supported Models
- `llama3` (recommended, 4.7GB)
- `llama3.2:3b` (good balance, 2GB)
- `tinyllama` (fast but limited, 637MB)
- `phi3` (Microsoft, 2.3GB)
- `gemma2:2b` (Google, 2GB)

### Function Calling

The AI can execute these functions:
- `add_task(title, description)`
- `list_tasks(status_filter)`
- `complete_task(task_id)`
- `delete_task(task_id)`
- `update_task(task_id, title, description)`

## Environment Variables

See `.env.example` for all required variables.

## Development

### Run Tests

\`\`\`bash
pytest
\`\`\`

### API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
