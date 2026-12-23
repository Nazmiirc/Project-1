import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { username } from "better-auth/plugins";
import { getDb } from "./db/index.js";
import * as schema from "./db/schema.js";

let cachedAuth = null;

export function getAuth() {
  if (!cachedAuth) {
    cachedAuth = betterAuth({
      database: drizzleAdapter(getDb(), {
        provider: "pg",
        schema: {
          user: schema.users,
          session: schema.sessions,
          account: schema.accounts,
          verification: schema.verifications,
        },
      }),
      secret: process.env.BETTER_AUTH_SECRET || "dev-secret-change-in-production-32chars",
      baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
      emailAndPassword: {
        enabled: true,
        minPasswordLength: 6,
      },
      user: {
        additionalFields: {
          nip: { type: "string", required: true },
          role: { type: "string", required: true, defaultValue: "employee" },
          buildingId: { type: "number", required: false },
          divisionId: { type: "number", required: false },
          groupId: { type: "number", required: false },
          workDurationMinutes: { type: "number", required: true, defaultValue: 540 },
          isActive: { type: "boolean", required: true, defaultValue: true },
        },
      },
      plugins: [username()],
    });
  }
  return cachedAuth;
}

export const auth = new Proxy(
  {},
  {
    get(_target, prop) {
      return getAuth()[prop];
    },
  }
);
