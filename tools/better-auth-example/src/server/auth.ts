import { betterAuth } from "better-auth"
import { db } from "./db.ts"

export const auth = betterAuth({
  database: db,
  emailAndPassword: {
    enabled: true
  },
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!
    }
  },
  trustedOrigins: ["http://localhost:5173"]
})

export type Session = typeof auth.$Infer.Session
