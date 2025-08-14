import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value

  if (!token) {
    // Redireciona para login se não estiver autenticado
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Permite continuar se tiver token
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'], // protege tudo exceto arquivos estáticos
}