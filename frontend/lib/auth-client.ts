import { createAuthClient } from "better-auth/react"
import { jwtClient } from "better-auth/client/plugins"

// Variable to store JWT token
export let jwtToken: string | null = null;

export const authClient = createAuthClient({
    baseURL: "http://localhost:3000", // the base url of your auth server
    plugins: [
        jwtClient()
    ],
    fetchOptions: {
        onSuccess: (ctx) => {
            // Capture JWT from the set-auth-jwt header on any auth response
            const jwt = ctx.response.headers.get("set-auth-jwt");
            if (jwt) {
                jwtToken = jwt;
                console.log("DEBUG: JWT Token captured from header:", jwt);
            }
        }
    }
})
