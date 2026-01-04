# Feature: Delete Task

## Description
Permanently remove a task.

## Endpoint
`DELETE /api/{user_id}/tasks/{task_id}`

## Logic
1. Verify JWT token and User ID match.
2. Find task by `{task_id}` AND `owner_id`.
3. If not found, return 404.
4. Delete record from database.
5. Return 204 No Content.
