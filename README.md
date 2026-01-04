# TaskFlow - AI-Powered Todo Application

A modern, full-stack todo application with AI chat assistant powered by local LLM (Llama 3) via Ollama.

## ✨ Features

- 📝 **Task Management**: Create, edit, delete, and organize tasks
- ✅ **Task Completion**: Mark tasks as complete/incomplete
- 🎯 **Priority Levels**: High, medium, and low priority tasks
- 🏷️ **Categories**: Organize tasks with custom categories and colors
- 📅 **Due Dates**: Set and track task deadlines
- 🔄 **Drag & Drop**: Reorder tasks with intuitive drag-and-drop
- 🤖 **AI Chat Assistant**: Natural language task management using Llama 3
- 🎨 **Modern UI**: Beautiful glassmorphism design with dark mode
- 🔐 **Authentication**: Secure user authentication with Stack Auth
- 💾 **Database**: PostgreSQL (Neon) or SQLite support
- 🌐 **Offline AI**: Local LLM via Ollama (no API costs)

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 15 (React 19)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Drag & Drop**: @dnd-kit
- **Auth**: Stack Auth / Better Auth

### Backend
- **Framework**: FastAPI (Python)
- **Database**: PostgreSQL (Neon) / SQLite
- **ORM**: SQLModel
- **AI**: Ollama (Llama 3 local LLM)
- **Auth**: JWT with Better Auth

## 📋 Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.10+
- **Ollama** (for AI chat features)
- **PostgreSQL** (optional, can use SQLite)

## 🚀 Quick Start

### 1. Clone the Repository

\`\`\`bash
git clone <your-repo-url>
cd PHASE-2
\`\`\`

### 2. Backend Setup

\`\`\`bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\\Scripts\\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your credentials

# Run backend
uvicorn app.main:app --reload
\`\`\`

Backend will run on: **http://localhost:8000**

### 3. Frontend Setup

\`\`\`bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your Stack Auth credentials

# Run frontend
npm run dev
\`\`\`

Frontend will run on: **http://localhost:3000**

### 4. Ollama Setup (for AI Chat)

\`\`\`bash
# Install Ollama from https://ollama.com/

# Download Llama 3 model
ollama pull llama3

# Verify installation
ollama list
\`\`\`

## 🔧 Environment Configuration

### Backend (.env)

\`\`\`env
# Database
DATABASE_URL=postgresql://user:pass@host:port/db

# Auth
BETTER_AUTH_SECRET=your_secret_here
STACK_SECRET_SERVER_KEY=your_stack_key

# AI (Optional)
GOOGLE_API_KEY=your_gemini_key  # For Gemini fallback
LOCAL_MODEL_NAME=llama3         # Ollama model
OLLAMA_BASE_URL=http://localhost:11434
\`\`\`

### Frontend (.env)

\`\`\`env
# Stack Auth
NEXT_PUBLIC_STACK_PROJECT_ID=your_project_id
NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY=your_key
STACK_SECRET_SERVER_KEY=your_secret

# Better Auth
BETTER_AUTH_SECRET=your_secret_here
\`\`\`

## 📚 API Documentation

Once the backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 🤖 AI Chat Features

The AI assistant can help you manage tasks using natural language:

- "Add a task to buy groceries"
- "Show my tasks"
- "Mark task 1 as done"
- "Delete task 2"
- "What tasks are pending?"

### Switching AI Models

Edit `backend/.env`:

\`\`\`env
# Options: llama3, tinyllama, llama3.2:3b, phi3, gemma2:2b
LOCAL_MODEL_NAME=llama3
\`\`\`

Then download the model:
\`\`\`bash
ollama pull <model-name>
\`\`\`

## 🏗️ Project Structure

\`\`\`
PHASE-2/
├── backend/              # FastAPI backend
│   ├── app/
│   │   ├── main.py      # API routes
│   │   ├── models.py    # Database models
│   │   ├── auth.py      # Authentication
│   │   ├── database.py  # Database config
│   │   └── chat_service_ollama.py  # AI chat
│   ├── requirements.txt
│   └── .env
├── frontend/            # Next.js frontend
│   ├── app/
│   │   ├── page.tsx    # Main todo page
│   │   ├── chat/       # AI chat page
│   │   └── components/ # UI components
│   ├── lib/            # Utilities
│   ├── package.json
│   └── .env
└── README.md
\`\`\`

## 🎨 Screenshots

[Add screenshots of your application here]

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- [Ollama](https://ollama.com/) for local LLM support
- [Stack Auth](https://stack-auth.com/) for authentication
- [Neon](https://neon.tech/) for serverless PostgreSQL
- Meta's Llama 3 model

## 📞 Support

For issues or questions, please open an issue on GitHub.
