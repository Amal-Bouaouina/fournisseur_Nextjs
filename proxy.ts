import { auth } from "@/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
  const isLoggedIn = !!req.auth
  const userRole = req.auth?.user?.role // On récupère le rôle (ADMIN ou ACHATS)
  
  const isOnDashboard = req.nextUrl.pathname.startsWith('/dashboard')
  const isOnAdmin = req.nextUrl.pathname.startsWith('/admin') // Les routes admin

  // 1. Si non connecté et essaie d'accéder à une page protégée
  if (!isLoggedIn && (isOnDashboard || isOnAdmin)) {
    return NextResponse.redirect(new URL('/login', req.nextUrl))
  }

  // 2. Si connecté, mais essaie d'accéder à une page Admin sans être Admin
  if (isLoggedIn && isOnAdmin && userRole !== 'ADMIN') {
    // On le redirige vers son dashboard normal
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl))
  }

  // 3. Si connecté et va sur /login, on le renvoie au dashboard
  if (isLoggedIn && req.nextUrl.pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/dashboard/:path*', '/suppliers/:path*', '/admin/:path*', '/login'],
}