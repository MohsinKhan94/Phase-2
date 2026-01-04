# Phase III — Todo AI Chatbot (MCP + Agentic Architecture)

## Overview

**Phase III** introduces an AI-powered conversational chatbot for managing Todo tasks using **natural language**.  
The system is built using a **stateless, tool-driven agent architecture** powered by **OpenAI Agents SDK** and an **MCP (Model Context Protocol) Server**, with full persistence via a database.

All development must follow the **Agentic Dev Stack workflow** and be executed inside **Google Anti-Gravity IDE** using **Spec-Kit Plus** and **Claude Code**.

> ❌ Manual coding is strictly forbidden  
> ✅ All implementation must be generated via specs, plans, and tasks

---

## Objective

Build a **production-grade Todo AI Chatbot** that:

- Understands natural language commands
- Uses MCP tools to manage tasks
- Maintains conversation continuity via database
- Operates in a fully stateless server environment
- Can recover conversations after restarts
- Scales horizontally

---

## Development Rules (Mandatory)

### Agentic Dev Stack Workflow

Every feature **must** follow this sequence:

1. **Write Specification (.md)**
2. **Generate Implementation Plan**
3. **Break Plan into Tasks**
4. **Implement via Claude Code**
5. **Review Tool Calls & Iterations**

📌 Anti-Gravity IDE will be used to orchestrate:
- Spec-Kit Plus
- Claude Code
- Iterative agent execution

---

## Technology Stack

| Component | Technology |
|---------|-----------|
Frontend | OpenAI ChatKit
Backend | Python FastAPI
AI Framework | OpenAI Agents SDK
MCP Server | Official MCP SDK
ORM | SQLModel
Database | Neon Serverless PostgreSQL
Authentication | Better Auth
IDE | Google Anti-Gravity IDE

---

## High-Level Architecture

┌─────────────────┐ ┌──────────────────────────────────────────────┐ ┌─────────────────┐
│ │ │ FastAPI Server │ │ │
│ ChatKit UI │────▶│ POST /api/{user_id}/chat │────▶│ Neon DB │
│ (Frontend) │ │ │ │ PostgreSQL │
│ │◀────│ OpenAI Agents SDK (Agent + Runner) │◀────│ │
│ │ │ │ │ │ - tasks │
│ │ │ ▼ │ │ - conversations │
│ │ │ MCP Server (Tools Layer) │ │ - messages │
└─────────────────┘ └──────────────────────────────────────────────┘ └─────────────────┘

yaml
Copy code

---

## Core Architectural Principles

- **Stateless Backend**
- **Tool-first AI design**
- **Database-persisted memory**
- **Single chat endpoint**
- **Agent-driven orchestration**
- **Horizontal scalability**

---

## Database Models

### Task
| Field | Type |
|------|------|
user_id | string
id | integer (PK)
title | string
description | string (optional)
completed | boolean
created_at | timestamp
updated_at | timestamp

### Conversation
| Field | Type |
|------|------|
user_id | string
id | integer (PK)
created_at | timestamp
updated_at | timestamp

### Message
| Field | Type |
|------|------|
user_id | string
id | integer (PK)
conversation_id | integer (FK)
role | enum(user, assistant)
content | text
created_at | timestamp

---

## Chat API Specification

### Endpoint

POST /api/{user_id}/chat

yaml
Copy code

### Request Body

| Field | Type | Required |
|------|------|----------|
conversation_id | integer | No
message | string | Yes

> If `conversation_id` is missing, create a new conversation.

### Response

| Field | Type |
|------|------|
conversation_id | integer
response | string
tool_calls | array

---

## MCP Server — Tool Specifications

### Tool: `add_task`

**Purpose:** Create a new task

**Parameters**
- user_id (string, required)
- title (string, required)
- description (string, optional)

**Returns**
- task_id
- status
- title

---

### Tool: `list_tasks`

**Purpose:** Retrieve tasks

**Parameters**
- user_id (string, required)
- status (optional: all | pending | completed)

**Returns**
- Array of task objects

---

### Tool: `complete_task`

**Purpose:** Mark task as completed

**Parameters**
- user_id (string, required)
- task_id (integer, required)

**Returns**
- task_id
- status
- title

---

### Tool: `delete_task`

**Purpose:** Delete a task

**Parameters**
- user_id (string, required)
- task_id (integer, required)

**Returns**
- task_id
- status
- title

---

### Tool: `update_task`

**Purpose:** Update task title or description

**Parameters**
- user_id (string, required)
- task_id (integer, required)
- title (optional)
- description (optional)

**Returns**
- task_id
- status
- title

---

## Agent Behavior Specification

| Scenario | Agent Action |
|--------|--------------|
Task creation intent | Call `add_task`
Listing intent | Call `list_tasks`
Completion intent | Call `complete_task`
Deletion intent | Call `delete_task`
Update intent | Call `update_task`
Ambiguous deletion | List → Ask → Delete
Confirmation | Always confirm action
Errors | Graceful user-friendly messages

---

## Stateless Conversation Flow

1. Receive user message
2. Load conversation history from DB
3. Append new user message
4. Persist user message
5. Execute agent with MCP tools
6. Persist assistant response
7. Return response to client
8. Forget all state

---

## Natural Language Coverage

| User Says | Agent Behavior |
|---------|----------------|
"Add a task to buy groceries" | add_task
"Show my tasks" | list_tasks(all)
"What's pending?" | list_tasks(pending)
"Mark task 3 done" | complete_task
"Delete meeting task" | list_tasks → delete_task
"Change task 1 title" | update_task
"I need to remember to pay bills" | add_task
"What have I completed?" | list_tasks(completed)

---

## Frontend — OpenAI ChatKit Setup

### Domain Allowlist (Required)

1. Deploy frontend (Vercel / GitHub Pages / Custom Domain)
2. Add domain to OpenAI allowlist:
Settings → Security → Domain Allowlist

markdown
Copy code
3. Generate domain key
4. Configure environment variable:

```env
NEXT_PUBLIC_OPENAI_DOMAIN_KEY=your-domain-key
⚠️ Hosted ChatKit works only after domain allowlisting
⚠️ localhost works without allowlist