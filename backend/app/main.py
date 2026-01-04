from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from typing import List, Optional
from sqlmodel import Field, Session, SQLModel, create_engine, select
from app.database import create_db_and_tables, get_session
from app.models import Task, Conversation, Message
from app.auth import get_current_user_id
from app.chat_service_ollama import ChatRequest, ChatResponse, process_chat

API_PREFIX = "/api"

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield

app = FastAPI(lifespan=lifespan)

# CORS Configuration
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get(f"{API_PREFIX}/")
def read_root():
    return {"message": "Welcome to the Todo App Backend"}

def validate_user(user_id: str, current_user_id: str):
    if user_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access forbidden: User ID mismatch")

@app.post(f"{API_PREFIX}/{{user_id}}/tasks", response_model=Task, status_code=status.HTTP_201_CREATED)
def create_task(user_id: str, task: Task, current_user_id: str = Depends(get_current_user_id), session: Session = Depends(get_session)):
    validate_user(user_id, current_user_id)
    db_task = Task(
        title=task.title, 
        description=task.description, 
        owner_id=current_user_id,
        due_date=task.due_date,
        priority=task.priority,
        category=task.category,
        category_color=task.category_color
    )
    session.add(db_task)
    session.commit()
    session.refresh(db_task)
    return db_task

@app.get(f"{API_PREFIX}/{{user_id}}/tasks", response_model=List[Task])
def read_tasks(user_id: str, current_user_id: str = Depends(get_current_user_id), session: Session = Depends(get_session)):
    validate_user(user_id, current_user_id)
    # Sort by order field
    tasks = session.exec(select(Task).where(Task.owner_id == current_user_id).order_by(Task.order)).all()
    return tasks

@app.patch(f"{API_PREFIX}/{{user_id}}/tasks/reorder", status_code=status.HTTP_204_NO_CONTENT)
def reorder_tasks(user_id: str, tasks_order: List[dict], current_user_id: str = Depends(get_current_user_id), session: Session = Depends(get_session)):
    """
    Accepts a list of dicts with {id: int, order: int}
    """
    validate_user(user_id, current_user_id)
    
    for item in tasks_order:
        task_id = item.get("id")
        new_order = item.get("order")
        
        if task_id is not None and new_order is not None:
            task = session.exec(select(Task).where(Task.id == task_id, Task.owner_id == current_user_id)).first()
            if task:
                task.order = new_order
                session.add(task)
    
    session.commit()
    return None

@app.get(f"{API_PREFIX}/{{user_id}}/tasks/{{task_id}}", response_model=Task)
def read_task(user_id: str, task_id: int, current_user_id: str = Depends(get_current_user_id), session: Session = Depends(get_session)):
    validate_user(user_id, current_user_id)
    task = session.exec(select(Task).where(Task.id == task_id, Task.owner_id == current_user_id)).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found or not owned by user")
    return task

@app.put(f"{API_PREFIX}/{{user_id}}/tasks/{{task_id}}", response_model=Task)
def update_task(user_id: str, task_id: int, task: Task, current_user_id: str = Depends(get_current_user_id), session: Session = Depends(get_session)):
    validate_user(user_id, current_user_id)
    db_task = session.exec(select(Task).where(Task.id == task_id, Task.owner_id == current_user_id)).first()
    if not db_task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found or not owned by user")
    
    db_task.title = task.title
    db_task.description = task.description
    db_task.completed = task.completed
    
    # Update new fields
    db_task.due_date = task.due_date
    db_task.priority = task.priority
    db_task.category = task.category
    db_task.category_color = task.category_color
    
    session.add(db_task)
    session.commit()
    session.refresh(db_task)
    return db_task

@app.delete(f"{API_PREFIX}/{{user_id}}/tasks/{{task_id}}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(user_id: str, task_id: int, current_user_id: str = Depends(get_current_user_id), session: Session = Depends(get_session)):
    validate_user(user_id, current_user_id)
    task = session.exec(select(Task).where(Task.id == task_id, Task.owner_id == current_user_id)).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found or not owned by user")
    session.delete(task)
    session.commit()
    return {"message": "Task deleted successfully"}

@app.patch(f"{API_PREFIX}/{{user_id}}/tasks/{{task_id}}/complete", response_model=Task)
def toggle_task_completion(user_id: str, task_id: int, current_user_id: str = Depends(get_current_user_id), session: Session = Depends(get_session)):
    validate_user(user_id, current_user_id)
    db_task = session.exec(select(Task).where(Task.id == task_id, Task.owner_id == current_user_id)).first()
    if not db_task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found or not owned by user")
    
    db_task.completed = not db_task.completed
    
    session.add(db_task)
    session.commit()
    session.refresh(db_task)
    return db_task


# ==================== PHASE 3: AI CHAT ENDPOINT ====================

@app.post(f"{API_PREFIX}/{{user_id}}/chat", response_model=ChatResponse)
def chat_endpoint(
    user_id: str,
    request: ChatRequest,
    current_user_id: str = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """
    AI-powered chat endpoint for natural language task management.
    
    Supports:
    - Creating tasks: "Add a task to buy groceries"
    - Listing tasks: "Show my tasks", "What's pending?"
    - Completing tasks: "Mark task 3 done"
    - Deleting tasks: "Delete the grocery task"
    - Updating tasks: "Change task 1 title to 'Pay bills'"
    """
    validate_user(user_id, current_user_id)
    return process_chat(session, current_user_id, request)
