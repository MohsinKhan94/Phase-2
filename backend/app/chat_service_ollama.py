"""
Chat endpoint using Ollama for local LLM (TinyLlama) with function calling
"""
from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from sqlmodel import Session, select
from fastapi import HTTPException, status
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
LOCAL_MODEL_NAME = os.getenv("LOCAL_MODEL_NAME", "llama3")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")


# MCP Tool Functions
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


def execute_function_call(function_name: str, arguments: Dict[str, Any], session: Session, user_id: str) -> Any:
    """Execute a function call based on the function name"""
    if function_name == "add_task":
        return add_task_tool(session, user_id, **arguments)
    elif function_name == "list_tasks":
        return list_tasks_tool(session, user_id, arguments.get("status_filter", "all"))
    elif function_name == "complete_task":
        return complete_task_tool(session, user_id, int(arguments["task_id"]))
    elif function_name == "delete_task":
        return delete_task_tool(session, user_id, int(arguments["task_id"]))
    elif function_name == "update_task":
        return update_task_tool(session, user_id, **arguments)
    else:
        raise ValueError(f"Unknown function: {function_name}")


def call_ollama(messages: List[Dict[str, str]], model: str = "llama3") -> str:
    """Call Ollama API for chat completion"""
    try:
        response = requests.post(
            f"{OLLAMA_BASE_URL}/api/chat",
            json={
                "model": model,
                "messages": messages,
                "stream": False,
                "options": {
                    "temperature": 0.3,  # Lower temperature for more consistent function calling
                    "num_predict": 200,  # Shorter responses for function calls
                    "top_p": 0.9
                }
            },
            timeout=120  # Increased timeout for larger models like Llama 3
        )
        response.raise_for_status()
        return response.json()["message"]["content"]
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=503, detail=f"Ollama service unavailable: {str(e)}. Make sure Ollama is running with 'ollama serve'")


def process_chat(session: Session, user_id: str, request: ChatRequest) -> ChatResponse:
    """Process chat using Ollama with function calling via JSON mode"""
    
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
    
    # Build conversation history
    messages = []
    
    # System prompt with function calling instructions - VERY EXPLICIT for TinyLlama
    system_prompt = """You are a task management assistant. You MUST call functions to help users.

CRITICAL: When a user asks about tasks, you MUST respond with JSON to call a function. Do NOT give generic responses.

AVAILABLE FUNCTIONS:
1. list_tasks - Show user's tasks
2. add_task - Create a new task
3. complete_task - Mark task as done
4. delete_task - Remove a task
5. update_task - Change task details

EXAMPLES:

User: "how many tasks do I have?"
You: {"function": "list_tasks", "arguments": {"status_filter": "all"}}

User: "show my tasks"
You: {"function": "list_tasks", "arguments": {"status_filter": "all"}}

User: "what's pending?"
You: {"function": "list_tasks", "arguments": {"status_filter": "pending"}}

User: "add a task to buy groceries"
You: {"function": "add_task", "arguments": {"title": "buy groceries"}}

User: "mark task 1 as done"
You: {"function": "complete_task", "arguments": {"task_id": 1}}

User: "delete task 2"
You: {"function": "delete_task", "arguments": {"task_id": 2}}

RULES:
- If user asks about tasks: call list_tasks
- If user wants to create: call add_task
- If user wants to complete: call complete_task
- If user wants to delete: call delete_task
- ALWAYS respond with JSON first, then I'll give you results
- After getting results, respond naturally to the user

Remember: ALWAYS use JSON format for function calls!"""

    messages.append({"role": "system", "content": system_prompt})
    
    # Add conversation history
    for msg in messages_db:
        messages.append({"role": msg.role, "content": msg.content})
    
    # Add current user message
    messages.append({"role": "user", "content": request.message})
    
    # Persist user message
    user_message = Message(
        conversation_id=conversation.id,
        user_id=user_id,
        role="user",
        content=request.message
    )
    session.add(user_message)
    session.commit()
    
    # Process with function calling loop
    tool_calls_made = []
    max_iterations = 5
    final_response = "I'm here to help with your tasks!"
    
    for iteration in range(max_iterations):
        # Get response from Ollama
        response_text = call_ollama(messages, LOCAL_MODEL_NAME)
        
        # Check if response is a function call (JSON format)
        is_function_call = False
        try:
            # Try to parse as JSON
            response_text_clean = response_text.strip()
            if response_text_clean.startswith("{") and response_text_clean.endswith("}"):
                response_json = json.loads(response_text_clean)
                
                if "function" in response_json and "arguments" in response_json:
                    # It's a function call
                    is_function_call = True
                    function_name = response_json["function"]
                    function_args = response_json["arguments"]
                    
                    # Execute the function
                    try:
                        result = execute_function_call(function_name, function_args, session, user_id)
                        tool_calls_made.append({
                            "tool": function_name,
                            "parameters": function_args,
                            "result": result
                        })
                        
                        # Add function result to conversation
                        messages.append({"role": "assistant", "content": response_text})
                        messages.append({"role": "user", "content": f"Function executed successfully. Result: {json.dumps(result)}. Now respond to the user naturally."})
                        
                    except Exception as e:
                        error_result = {"error": str(e)}
                        tool_calls_made.append({
                            "tool": function_name,
                            "parameters": function_args,
                            "result": error_result
                        })
                        messages.append({"role": "assistant", "content": response_text})
                        messages.append({"role": "user", "content": f"Function failed with error: {str(e)}. Tell the user about the error."})
        except json.JSONDecodeError:
            pass
        
        # FALLBACK: If model didn't call a function but should have, force it
        if not is_function_call and iteration == 0:
            user_msg_lower = request.message.lower()
            
            # Detect if user is asking about tasks
            if any(keyword in user_msg_lower for keyword in ["how many", "show", "list", "what task", "my task", "tasks", "pending", "completed", "todo"]):
                # Force list_tasks call
                try:
                    result = execute_function_call("list_tasks", {"status_filter": "all"}, session, user_id)
                    tool_calls_made.append({
                        "tool": "list_tasks",
                        "parameters": {"status_filter": "all"},
                        "result": result
                    })
                    
                    # Generate response based on results
                    task_count = len(result)
                    if task_count == 0:
                        final_response = "You don't have any tasks yet. Would you like to create one?"
                    else:
                        pending = len([t for t in result if not t.get("completed")])
                        completed = task_count - pending
                        task_list = "\n".join([f"- {t['title']} {'✓' if t.get('completed') else '○'}" for t in result[:5]])
                        final_response = f"You have {task_count} task{'s' if task_count != 1 else ''} ({pending} pending, {completed} completed).\n\n{task_list}"
                        if task_count > 5:
                            final_response += f"\n... and {task_count - 5} more"
                    break
                except Exception as e:
                    final_response = f"I tried to fetch your tasks but encountered an error: {str(e)}"
                    break
        
        if not is_function_call:
            # Not a function call, it's the final response
            final_response = response_text
            break
    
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
