'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'  // import do router do Next.js
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export default function LoginPage() {
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()  // hook para navegação programática

  const handleLogin = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('http://localhost:8000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // necessário para cookies httpOnly
        body: JSON.stringify({
          username: login,
          password: senha,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        const message = data.detail || 'Erro no login'
        throw new Error(message)
      }

      // Redireciona para página protegida após login
      router.push('/home')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#1E3A8A] p-4 overflow-hidden">
      {/* Brilho animado no fundo */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 left-1/4 w-72 h-72 rounded-full bg-cyan-400 opacity-20 blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-1/3 w-64 h-64 rounded-full bg-blue-600 opacity-30 blur-2xl animate-pulse animation-delay-1000" />
      </div>

      <div
        className="relative backdrop-blur-lg bg-white/10 border border-white/20 rounded-tl-none rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.6)] shadow-cyan-500/40
                   px-6 py-10 w-full max-w-md max-h-[480px] flex flex-col justify-center
                   sm:px-8 sm:py-12
                   xs:max-w-[95%] xs:px-4 xs:py-8"
      >
        <h1 className="text-3xl font-bold text-center text-[#E0F2FE] drop-shadow mb-6">Painel de Acesso</h1>
        <form
          onSubmit={e => {
            e.preventDefault()
            handleLogin()
          }}
          className="space-y-5"
        >
          <Input
            type="text"
            placeholder="Login"
            value={login}
            onChange={e => setLogin(e.target.value)}
            required
            className="bg-white/20 border-white/30 text-white placeholder:text-slate-300 backdrop-blur focus:ring-2 focus:ring-cyan-400 py-2"
          />
          <Input
            type="password"
            placeholder="Senha"
            value={senha}
            onChange={e => setSenha(e.target.value)}
            required
            className="bg-white/20 border-white/30 text-white placeholder:text-slate-300 backdrop-blur focus:ring-2 focus:ring-cyan-400 py-2"
          />
          <Button
            type="submit"
            className="w-full bg-[#06B6D4] hover:bg-[#0891B2] text-white font-semibold py-3"
            disabled={loading}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>
        {error && (
          <p className="mt-4 text-center text-red-500 font-semibold select-none">{error}</p>
        )}
        <p className="mt-6 text-center text-cyan-400 font-semibold select-none">RICO BOT'S</p>
      </div>
    </div>
  )
}