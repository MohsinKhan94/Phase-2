"""
Chat endpoint and MCP tools for AI-powered task management using Local LLM (Ollama) or Google Gemini
"""
from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from sqlmodel import Session, select
from fastapi import HTTPException, status
import google.generativeai as genai
import os
import json
import requests

from app.models import Task, Conversation, Message


# Pydantic models for request/response
class ChatRequest(BaseModel):
    conversation_id: Optional[int] = None
    message: str


class ChatResponse(BaseModel):
    conversation_id: int
    response: str
    tool_calls: List[Dict[str, Any]] = []


# Configuration
USE_LOCAL_LLM = os.getenv("USE_LOCAL_LLM", "true").lower() == "true"
LOCAL_MODEL_NAME = os.getenv("LOCAL_MODEL_NAME", "tinyllama")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")

# Configure Gemini (fallback)
if not USE_LOCAL_LLM:
    genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))


# MCP Tool Functions (Inline Implementation)
def add_task_tool(session: Session, user_id: str, title: str, description: Optional[str] = None) -> Dict[str, Any]:
    """Create a new task for the user"""
    try:
        task = Task(
            title=title,
            description=description,
            owner_id=user_id,
            completed=False
        )
        session.add(task)
        session.commit()
        session.refresh(task)
        
        return {
            "task_id": task.id,
            "status": "created",
            "title": task.title,
            "description": task.description
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create task: {str(e)}")


def list_tasks_tool(session: Session, user_id: str, status_filter: str = "all") -> List[Dict[str, Any]]:
    """List tasks for the user with optional status filter"""
    try:
        query = select(Task).where(Task.owner_id == user_id).order_by(Task.order)
        
        if status_filter == "pending":
            query = query.where(Task.completed == False)
        elif status_filter == "completed":
            query = query.where(Task.completed == True)
        
        tasks = session.exec(query).all()
        
        return [
            {
                "id": task.id,
                "title": task.title,
                "description": task.description,
                "completed": task.completed,
                "priority": task.priority,
                "category": task.category,
                "due_date": task.due_date.isoformat() if task.due_date else None
            }
            for task in tasks
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list tasks: {str(e)}")


def complete_task_tool(session: Session, user_id: str, task_id: int) -> Dict[str, Any]:
    """Mark a task as completed"""
    try:
        task = session.exec(
            select(Task).where(Task.id == task_id, Task.owner_id == user_id)
        ).first()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        task.completed = True
        session.add(task)
        session.commit()
        session.refresh(task)
        
        return {
            "task_id": task.id,
            "status": "completed",
            "title": task.title
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to complete task: {str(e)}")


def delete_task_tool(session: Session, user_id: str, task_id: int) -> Dict[str, Any]:
    """Delete a task"""
    try:
        task = session.exec(
            select(Task).where(Task.id == task_id, Task.owner_id == user_id)
        ).first()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        task_info = {"task_id": task.id, "status": "deleted", "title": task.title}
        session.delete(task)
        session.commit()
        
        return task_info
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete task: {str(e)}")


def update_task_tool(
    session: Session,
    user_id: str,
    task_id: int,
    title: Optional[str] = None,
    description: Optional[str] = None
) -> Dict[str, Any]:
    """Update a task's title or description"""
    try:
        task = session.exec(
            select(Task).where(Task.id == task_id, Task.owner_id == user_id)
        ).first()
        
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        if title is not None:
            task.title = title
        if description is not None:
            task.description = description
        
        session.add(task)
        session.commit()
        session.refresh(task)
        
        return {
            "task_id": task.id,
            "status": "updated",
            "title": task.title,
            "description": task.description
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update task: {str(e)}")


# Tool definitions for Gemini function calling (using proper format for v0.3.2)
# Using protobuf constants for type field
import google.ai.generativelanguage as glm

TOOLS = [{
    "function_declarations": [
        {
            "name": "add_task",
            "description": "Create a new task for the user",
            "parameters": {
                "type": glm.Type.OBJECT,
                "properties": {
                    "title": {
                        "type": glm.Type.STRING,
                        "description": "The task title"
                    },
                    "description": {
                        "type": glm.Type.STRING,
                        "description": "Optional task description"
                    }
                },
                "required": ["title"]
            }
        },
        {
            "name": "list_tasks",
            "description":  "List user's tasks with optional status filter",
            "parameters": {
                "type": glm.Type.OBJECT,
                "properties": {
                    "status_filter": {
                        "type": glm.Type.STRING,
                        "description": "Filter tasks by status: all, pending, or completed"
                    }
                }
            }
        },
        {
            "name": "complete_task",
            "description": "Mark a task as completed",
            "parameters": {
                "type": glm.Type.OBJECT,
                "properties": {
                    "task_id": {
                        "type": glm.Type.NUMBER,
                        "description": "The ID of the task to complete"
                    }
                },
                "required": ["task_id"]
            }
        },
        {
            "name": "delete_task",
            "description": "Delete a task",
            "parameters": {
                "type": glm.Type.OBJECT,
                "properties": {
                    "task_id": {
                        "type": glm.Type.NUMBER,
                        "description": "The ID of the task to delete"
                    }
                },
                "required": ["task_id"]
            }
        },
        {
            "name": "update_task",
            "description": "Update a task's title or description",
            "parameters": {
                "type": glm.Type.OBJECT,
                "properties": {
                    "task_id": {
                        "type": glm.Type.NUMBER,
                        "description": "The ID of the task to update"
                    },
                    "title": {
                        "type": glm.Type.STRING,
                        "description": "New task title"
                    },
                    "description": {
                        "type": glm.Type.STRING,
                        "description": "New task description"
                    }
                },
                "required": ["task_id"]
            }
        }
    ]
}]


def execute_function_call(function_name: str, arguments: Dict[str, Any], session: Session, user_id: str) -> Any:
    """Execute a function call based on the function name"""
    if function_name == "add_task":
        return add_task_tool(session, user_id, **arguments)
    elif function_name == "list_tasks":
        return list_tasks_tool(session, user_id, arguments.get("status_filter", "all"))
    elif function_name == "complete_task":
        return complete_task_tool(session, user_id, arguments["task_id"])
    elif function_name == "delete_task":
        return delete_task_tool(session, user_id, arguments["task_id"])
    elif function_name == "update_task":
        return update_task_tool(session, user_id, **arguments)
    else:
        raise ValueError(f"Unknown function: {function_name}")


def process_chat(session: Session, user_id: str, request: ChatRequest) -> ChatResponse:
    """Process a chat message with the Gemini AI agent"""
    
    # Get or create conversation
    if request.conversation_id:
        conversation = session.exec(
            select(Conversation).where(
                Conversation.id == request.conversation_id,
                Conversation.user_id == user_id
            )
        ).first()
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        # Create new conversation
        conversation = Conversation(user_id=user_id)
        session.add(conversation)
        session.commit()
        session.refresh(conversation)
    
    # Load conversation history
    messages_db = session.exec(
        select(Message).where(Message.conversation_id == conversation.id).order_by(Message.created_at)
    ).all()
    
    # Create Gemini model with function calling (without system_instruction for compatibility)
    model = genai.GenerativeModel(
        model_name="gemini-2.5-flash",
        tools=TOOLS
    )
    
    # Build chat history for Gemini with system message at the beginning
    history = []
    
    # Add system instruction as first user/model exchange
    if len(messages_db) == 0:
        # Only add system instruction for new conversations
        history.append({
            "role": "user",
            "parts": ["You are a helpful task management assistant. Help me manage my todo tasks through natural language. Available actions: Create tasks, List tasks, Complete tasks, Delete tasks, Update tasks. Be friendly, concise, and always confirm actions. IMPORTANT: When you call a function and get results (like task IDs from list_tasks), remember those IDs and use them intelligently. If a user says 'delete it' or 'complete it' right after you list a task, use the ID from your previous function result. Be smart and contextual - don't ask for information you already have."]
        })
        history.append({
            "role": "model",
            "parts": ["I understand! I'm your task management assistant. I can help you create, list, complete, delete, and update tasks using natural language. I'll be smart about using context - if I just showed you a task, I'll remember its ID for follow-up actions. Just tell me what you'd like to do with your tasks!"]
        })
    
    # Add conversation history
    for msg in messages_db:
        history.append({
            "role": "user" if msg.role == "user" else "model",
            "parts": [msg.content]
        })
    
    # Start chat session with history
    chat = model.start_chat(history=history)
    
    # Persist user message
    user_message = Message(
        conversation_id=conversation.id,
        user_id=user_id,
        role="user",
        content=request.message
    )
    session.add(user_message)
    session.commit()
    
    # Send message and handle function calls
    tool_calls_made = []
    max_iterations = 5
    response = None
    
    for iteration in range(max_iterations):
        if iteration == 0:
            # First iteration: send user message
            response = chat.send_message(request.message)
        else:
            # Subsequent iterations: send function results as text
            # For older API compatibility, just send the result as text
            function_result_text = f"Function result: {json.dumps(tool_calls_made[-1]['result'])}"
            response = chat.send_message(function_result_text)
        
        # Check if model wants to call functions
        if response.candidates[0].content.parts[0].function_call:
            function_call = response.candidates[0].content.parts[0].function_call
            function_name = function_call.name
            function_args = {}
            
            # Extract arguments
            for key, value in function_call.args.items():
                function_args[key] = value
            
            # Execute the function
            try:
                result = execute_function_call(function_name, function_args, session, user_id)
                tool_calls_made.append({
                    "tool": function_name,
                    "parameters": function_args,
                    "result": result
                })
            except Exception as e:
                # Handle errors
                tool_calls_made.append({
                    "tool": function_name,
                    "parameters": function_args,
                    "result": {"error": str(e)}
                })
        else:
            # No function call, we have the final response
            break
    
    # Get final text response - handle both simple and complex responses
    try:
        final_response = response.text
    except ValueError:
        # Response has multiple parts, extract text from parts
        text_parts = []
        for part in response.candidates[0].content.parts:
            if hasattr(part, 'text'):
                text_parts.append(part.text)
        final_response = ' '.join(text_parts) if text_parts else "Task completed successfully."
    
    # Persist assistant response
    assistant_msg = Message(
        conversation_id=conversation.id,
        user_id=user_id,
        role="assistant",
        content=final_response
    )
    session.add(assistant_msg)
    
    # Update conversation timestamp
    conversation.updated_at = datetime.utcnow()
    session.add(conversation)
    session.commit()
    
    return ChatResponse(
        conversation_id=conversation.id,
        response=final_response,
        tool_calls=tool_calls_made
    )
