'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import useAuth from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()
  const { loading, authenticated, user, logout } = useAuth()

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#0F172A] to-[#1E3A8A]">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    )
  }

  if (!authenticated) {
    router.push('/login')
    return null
  }

  const cards = [
    {
      title: "Conectar Sessão Nova",
      description: "Inicie o pareamento de uma nova sessão com o WhatsApp.",
      route: "/conectar",
    },
    {
      title: "Disparar Mensagem",
      description: "Envie mensagens automáticas para sua lista.",
      route: "/disparo",
    },
    {
      title: "Sessões Ativas",
      description: "Veja quais sessões estão conectadas no momento.",
      route: "/sessoes",
    },
    {
      title: "Configurar Envio",
      description: "Configure parâmetros e preferências de envio.",
      route: "/configurar-envio",
      adminOnly: true,
    },
    {
      title: "Criar Campanha",
      description: "Crie e gerencie suas campanhas personalizadas.",
      route: "/criar-campanha",
    },
  ]

  const visibleCards = cards.filter(card => {
    if (card.adminOnly) {
      return user?.role === "admin"
    }
    return true
  })

  return (
    <div className="relative h-screen overflow-hidden p-6">
      {/* Bolhas e fundo animado */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none -z-10">
        <div className="absolute top-10 left-1/4 w-72 h-72 rounded-full bg-cyan-400 opacity-20 blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-1/3 w-64 h-64 rounded-full bg-blue-600 opacity-30 blur-2xl animate-pulse animation-delay-1000" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A] to-[#1E3A8A]" />
      </div>

      <main className="max-w-6xl mx-auto h-full flex flex-col justify-between text-white">
        <div>
          <div className="absolute top-6 right-8 text-white text-lg font-semibold drop-shadow-md shadow-black/50">
            RICO BOT'S
          </div>

          <div className="mb-8">
            <h1 className="text-4xl font-bold drop-shadow-md shadow-black/60 mb-2">
              Olá, {user?.username} 👋
            </h1>
            <p className="text-cyan-300 drop-shadow-sm shadow-black/40">
              Bem-vindo ao seu painel de controle. Use os atalhos abaixo para navegar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCards.map(({ title, description, route }) => (
              <Card
                key={title}
                className="bg-white/10 border border-white/20 cursor-pointer
                           hover:shadow-[0_0_25px_rgba(0,0,0,0.9)] transition-shadow duration-300"
                onClick={() => router.push(route)}
              >
                <CardHeader>
                  <CardTitle className="text-white drop-shadow-sm shadow-black/50">
                    {title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-cyan-200 drop-shadow-sm shadow-black/40">
                  {description}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-0 pb-6">
          <Button
            onClick={() => logout()}
            variant="destructive"
            className="shadow-black/50 shadow-md"
          >
            Sair
          </Button>
        </div>
      </main>
    </div>
  )
}
