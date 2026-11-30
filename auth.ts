import NextAuth from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

export const instant = false;
const prisma = new PrismaClient()

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          console.log("❌ Erreur: Email ou mot de passe manquant dans le formulaire");
          return null
        }

        console.log("🔍 Recherche de l'utilisateur:", credentials.email);

        // 1. Chercher l'utilisateur dans la base
        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string }
        })

        // 2. Vérifier si l'utilisateur existe et a un mot de passe
        if (!user || !user.password) {
          console.log("❌ Erreur: Utilisateur non trouvé ou mot de passe non défini");
          return null
        }

        // 3. Vérifier si le compte a été activé
        if (!user.isVerified) {
          console.log("❌ Erreur: Le compte n'est pas encore activé via l'email");
          return null
        }

        console.log("✅ Utilisateur trouvé. Vérification du mot de passe...");

        // 4. Vérifier le mot de passe
        const isPasswordValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        )

        if (!isPasswordValid) {
          console.log("❌ Erreur: Le mot de passe ne correspond pas");
          return null
        }

        console.log("🎉 Connexion réussie pour:", user.email);

        // 5. Retourner l'utilisateur
        return { 
          id: user.id, 
          name: user.name, 
          email: user.email, 
          role: user.role 
        }
      }
    })
  ],
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string; 
      }
      return session
    }
  },
  secret: process.env.NEXTAUTH_SECRET,

  // 👇 AJOUTEZ CECI POUR FORCER LA DÉCONNEXION À LA FERMETURE DU NAVIGATEUR 👇
  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        // En n'indiquant NI "maxAge" NI "expires", 
        // le navigateur supprimera ce cookie dès qu'il sera fermé.
      },
    },
  },
})