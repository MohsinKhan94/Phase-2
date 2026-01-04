# Feature: Update Task

## Description
Modify an existing task's details or completion status.

## Endpoint
`PUT /api/{user_id}/tasks/{task_id}`
`PATCH /api/{user_id}/tasks/{task_id}/complete`

## Logic
1. Verify JWT token and User ID match.
2. Find task by `{task_id}` AND `owner_id`.
3. If not found, return 404.
4. Update fields or toggle `completed` status.
5. Save and return updated task.
