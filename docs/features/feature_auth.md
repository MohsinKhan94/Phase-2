# Feature: User Authentication

## Description
Secure user access using Better Auth with JWT strategy.

## Requirements
- Users must sign up/sign in to access the application.
- Authentication state is managed by Better Auth on the frontend.
- Backend verifies identity via JWT tokens passed in the `Authorization` header.

## Technical Implementation
- **Frontend**: Better Auth library (client-side).
- **Backend**: Python `jose` library to decode JWT and extract `sub` (User ID).
- **Security**: Shared secret key (`BETTER_AUTH_SECRET`) between frontend and backend.
