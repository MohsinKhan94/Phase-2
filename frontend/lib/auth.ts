import { betterAuth } from "better-auth";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

import { jwt } from "better-auth/plugins"; // Import the JWT plugin
import { nextCookies } from "better-auth/next-js"; // For Next.js cookie handling

export const auth = betterAuth({
  database: pool,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 1, 
  },
  socialProviders: {
      // Add providers here if needed
  },
  plugins: [
    nextCookies(), // Integrate Next.js cookie handling
    jwt({
      secret: process.env.BETTER_AUTH_SECRET as string, // Your JWT secret from environment variables
      accessTokenExpiresIn: "1h", // Example: Access token expiration
      refreshTokenExpiresIn: "7d", // Example: Refresh token expiration
      // You can also configure token issuance and verification callbacks
    }),
  ],
});
