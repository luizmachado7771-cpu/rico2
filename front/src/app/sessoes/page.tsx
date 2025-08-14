'use client'

import { useEffect, useState, useCallback } from 'react'
import useAuth from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import QRCode from 'qrcode' // npm install qrcode

interface Session {
  sessionId: string
  connected: boolean
  pairingCode?: string
  qr?: string
}

export default function SessionsPage() {
  const router = useRouter()
  const { loading, authenticated, user } = useAuth()

  const [sessions, setSessions] = useState<Session[]>([])
  const [qrImages, setQrImages] = useState<{ [key: string]: string }>({})
  const [error, setError] = useState('')

  const userId = user?.user_id

  const fetchSessions = useCallback(async () => {
    if (!userId) return

    setError('')
    try {
      const res = await fetch(`http://localhost:4000/sessions?userId=${userId}`)
      if (!res.ok) throw new Error('Erro ao buscar sessões')
      const data: Session[] = await res.json()
      setSessions(data)
    } catch (err: any) {
      setError(err.message || 'Erro desconhecido')
    }
  }, [userId])

  // Atualiza QR Codes sempre que as sessões mudarem
  useEffect(() => {
    sessions.forEach(session => {
      if (session.qr) {
        QRCode.toDataURL(session.qr)
          .then(url => {
            setQrImages(prev => ({ ...prev, [session.sessionId]: url }))
          })
          .catch(err => {
            console.error('Erro ao gerar QR code:', err)
            setQrImages(prev => ({ ...prev, [session.sessionId]: '' }))
          })
      } else {
        setQrImages(prev => ({ ...prev, [session.sessionId]: '' }))
      }
    })
  }, [sessions])

  const disconnectSession = async (sessionId: string) => {
    if (!userId) return
    if (!confirm(`Deseja desconectar a sessão "${sessionId}"?`)) return

    try {
      const res = await fetch('http://localhost:4000/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, userId }),
      })
      const data = await res.json()
      if (data.success) {
        fetchSessions()
      } else {
        alert('Erro ao desconectar: ' + (data.error || 'Erro desconhecido'))
      }
    } catch (err: any) {
      alert('Erro ao desconectar: ' + err.message)
    }
  }

  const removeSession = async (sessionId: string) => {
    if (!userId) return
    if (!confirm(`Tem certeza que deseja excluir a sessão "${sessionId}" permanentemente?`)) return

    try {
      const res = await fetch('http://localhost:4000/remove-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, userId }),
      })
      const data = await res.json()
      if (data.success) {
        fetchSessions()
      } else {
        alert('Erro ao excluir: ' + (data.error || 'Erro desconhecido'))
      }
    } catch (err: any) {
      alert('Erro ao excluir: ' + err.message)
    }
  }

  // Redireciona para login se não autenticado
  useEffect(() => {
    if (!loading && !authenticated) {
      router.push('/login')
    }
  }, [loading, authenticated, router])

  // Busca sessões quando userId estiver disponível
  useEffect(() => {
    if (userId) {
      fetchSessions()
      const interval = setInterval(fetchSessions, 5000) // Atualiza a cada 5s
      return () => clearInterval(interval)
    }
  }, [userId, fetchSessions])

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#0F172A] to-[#1E3A8A]">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    )
  }

  if (!authenticated) return null

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6 overflow-auto">
      <div className="w-full max-w-2xl bg-blue-50 p-8 rounded-2xl shadow-md text-gray-900 flex flex-col gap-6">
        <h1 className="text-3xl font-semibold text-center">Sessões Ativas</h1>

        <Button
          onClick={fetchSessions}
          className="self-center bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md"
        >
          Atualizar Sessões
        </Button>

        {error && (
          <div className="text-red-600 text-center font-semibold">{error}</div>
        )}

        {!sessions.length && !loading && (
          <p className="text-center text-gray-700">Nenhuma sessão ativa.</p>
        )}

        <div className="flex flex-col gap-4">
          {sessions.map((session) => (
            <div
              key={session.sessionId}
              className="bg-white rounded-lg shadow-sm p-4 flex flex-col gap-2 border border-gray-300"
            >
              <div>
                <p className="font-semibold text-lg">{session.sessionId}</p>
                <p className="text-gray-600">
                  Status:{' '}
                  {session.connected ? (
                    <span className="text-green-600 font-bold">Conectado</span>
                  ) : (
                    <span className="text-red-600 font-bold">Desconectado</span>
                  )}
                </p>
                <p className="text-sm font-mono text-gray-700">
                  Código: {session.pairingCode || '---'}
                </p>
              </div>

              {!session.connected && qrImages[session.sessionId] && (
                <div className="flex justify-center p-2 bg-gray-100 rounded">
                  <img
                    src={qrImages[session.sessionId]}
                    alt="QR Code"
                    className="max-w-xs rounded-lg shadow-md"
                  />
                </div>
              )}

              <div className="flex gap-2 mt-2">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => disconnectSession(session.sessionId)}
                >
                  Desconectar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => removeSession(session.sessionId)}
                  className="text-gray-600 hover:text-red-600"
                >
                  Excluir
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
