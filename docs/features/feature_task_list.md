# Feature: List Tasks

## Description
Display a list of tasks belonging to the authenticated user.

## Endpoint
`GET /api/{user_id}/tasks`

## Logic
1. Verify JWT token.
2. Ensure `{user_id}` in URL matches the token's subject (`sub`).
3. Query database for tasks where `owner_id` == `{user_id}`.
4. Return list of tasks.
