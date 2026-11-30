import { DefaultSession } from "next-auth"

// On dit à TypeScript que l'utilisateur et la session ont un champ "role"
declare module "next-auth" {
  interface Session {
    user: {
      role: string; // Ou 'ADMIN' | 'ACHATS' si vous préférez
    } & DefaultSession["user"]
  }

  interface User {
    role: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: string;
  }
}