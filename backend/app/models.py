from typing import Optional
from datetime import datetime
from sqlmodel import Field, SQLModel
from enum import Enum

# Enum for message roles
class MessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"

class Task(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    description: Optional[str] = None
    completed: bool = False
    owner_id: str = Field(index=True)
    
    # New fields for enhanced features
    due_date: Optional[datetime] = None
    priority: str = Field(default="medium")  # high, medium, low
    category: Optional[str] = None
    category_color: Optional[str] = Field(default="#667eea")  # Default purple
    order: int = Field(default=0)  # For drag & drop ordering


class Conversation(SQLModel, table=True):
    """Represents a chat conversation session"""
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)  # Owner of the conversation
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Message(SQLModel, table=True):
    """Represents individual messages in a conversation"""
    id: Optional[int] = Field(default=None, primary_key=True)
    conversation_id: int = Field(foreign_key="conversation.id", index=True)
    user_id: str = Field(index=True)  # For user isolation
    role: str = Field(default="user")  # "user" or "assistant"
    content: str  # Message text
    created_at: datetime = Field(default_factory=datetime.utcnow)
