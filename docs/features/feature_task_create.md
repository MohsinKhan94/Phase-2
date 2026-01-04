# Feature: Create Task

## Description
Allow authenticated users to create new tasks.

## Endpoint
`POST /api/{user_id}/tasks`

## Logic
1. Verify JWT token.
2. Ensure `{user_id}` in URL matches token.
3. Accept `title` and optional `description`.
4. Create new Task record with `owner_id` set to `{user_id}`.
5. Return created task.
