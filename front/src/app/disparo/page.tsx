'use client'

import { useEffect, useState, useCallback } from 'react'
import useAuth from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { Loader2, RefreshCw } from 'lucide-react'

const API_FLASK_URL = 'http://localhost:5000'
const API_BAILEYS_URL = 'http://localhost:4000'

interface Session {
  sessionId: string
  connected: boolean
}

interface Campaign {
  id: number
  nome: string
  descricao?: string
}

export default function DisparaPage() {
  const router = useRouter()
  const { loading, authenticated, user, atualizarCreditos } = useAuth()

  const [sessions, setSessions] = useState<Session[]>([])
  const [sessionId, setSessionId] = useState('')
  const [campanhas, setCampanhas] = useState<Campaign[]>([])
  const [campanha, setCampanha] = useState('')
  const [numero, setNumero] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [mensagemCampanha, setMensagemCampanha] = useState('')
  const [intervalo, setIntervalo] = useState<number>(30)
  const [logs, setLogs] = useState<string>('Nenhum log ainda.')
  const [sucesso, setSucesso] = useState(0)
  const [erro, setErro] = useState(0)
  const [progresso, setProgresso] = useState(0)
  const [status, setStatus] = useState('')
  const [creditosLocais, setCreditosLocais] = useState(user?.creditos || 0)

  const userId = user?.user_id
  const creditos = creditosLocais

  // Redireciona se não autenticado
  useEffect(() => {
    if (!loading && !authenticated) router.push('/login')
  }, [loading, authenticated, router])

  // Atualiza créditos a cada 3s
  useEffect(() => {
    const interval = setInterval(() => {
      atualizarCreditos()
      if (user) setCreditosLocais(user.creditos)
    }, 3000)
    return () => clearInterval(interval)
  }, [user, atualizarCreditos])

  // Carrega sessões
  const carregarSessoes = useCallback(async () => {
    if (!userId) return
    try {
      const res = await fetch(`${API_BAILEYS_URL}/sessions?userId=${userId}`)
      const data: Session[] = await res.json()
      if (Array.isArray(data)) setSessions(data)
    } catch (err) {
      console.error('Erro ao carregar sessões', err)
    }
  }, [userId])

  // Carrega campanhas
  const carregarCampanhas = useCallback(async () => {
    if (!userId) return
    try {
      const res = await fetch(`${API_FLASK_URL}/campanhas?userId=${userId}`, {
        credentials: 'include',
      })
      const data = await res.json()
      if (data.campanhas && Array.isArray(data.campanhas)) setCampanhas(data.campanhas)
    } catch (err) {
      console.error('Erro ao carregar campanhas', err)
    }
  }, [userId])

  useEffect(() => {
    if (authenticated) {
      carregarSessoes()
      carregarCampanhas()
    }
  }, [authenticated, carregarSessoes, carregarCampanhas])

  // Atualiza logs e status
  const atualizarStatus = async (sessao?: string) => {
    const id = sessao || sessionId
    if (!id || !userId) return
    try {
      const res = await fetch(`${API_FLASK_URL}/status/${id}/${userId}`)
      const data = await res.json()
      setLogs(data.logs?.join('\n') || 'Nenhum log ainda.')
      setProgresso(data.progresso ?? 0)
      setSucesso(data.sucesso ?? 0)
      setErro(data.erros ?? 0)
      setStatus(data.status || '')
    } catch (err) {
      console.error('Erro ao atualizar status:', err)
    }
  }

  // Atualização automática de logs e status da sessão selecionada
  useEffect(() => {
    if (!sessionId) return
    // Reseta campos ao trocar de sessão
    setLogs('Nenhum log ainda.')
    setProgresso(0)
    setSucesso(0)
    setErro(0)
    setStatus('')
    const interval = setInterval(() => atualizarStatus(), 3000)
    return () => clearInterval(interval)
  }, [sessionId])

  // Enviar mensagem única
  const enviarUnico = async () => {
    if (!sessionId || !numero || !mensagem) return alert('Preencha todos os campos')
    if (creditos <= 0) return alert('Você não possui créditos suficientes')
    if (!userId) return alert('Usuário não identificado')
    try {
      const res = await fetch(`${API_FLASK_URL}/enviar_mensagem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sessionId, numero, mensagem, userId }),
      })
      const data = await res.json()
      if (data.status === 'ok') {
        alert('Envio iniciado com sucesso')
        atualizarCreditos()
        atualizarStatus()
      } else alert(data.erro || 'Erro no envio da mensagem única')
    } catch (err) {
      alert('Erro ao enviar mensagem única')
      console.error(err)
    }
  }

  // Enviar campanha
  const enviarCampanha = async () => {
    if (!sessionId || !campanha) return alert('Selecione sessão e campanha')
    if (!mensagemCampanha.trim()) return alert('Digite a mensagem da campanha')
    if (intervalo <= 0) return alert('Intervalo deve ser maior que zero')
    if (creditos <= 0) return alert('Você não possui créditos suficientes')
    if (!userId) return alert('Usuário não identificado')
    try {
      const res = await fetch(`${API_FLASK_URL}/enviar_campanha`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, campanha, mensagem: mensagemCampanha, intervalo, userId }),
        credentials: 'include',
      })
      const data = await res.json()
      if (data.status === 'ok') {
        alert(`Iniciado envio da campanha "${campanha}"`)
        atualizarStatus()
      } else alert(data.erro || 'Erro ao iniciar envio da campanha')
    } catch (err) {
      alert('Erro ao enviar campanha')
      console.error(err)
    }
  }

  // Controle (pausar/continuar/parar)
  const enviarControle = async (acao: string) => {
    if (!sessionId || !userId) return alert('Usuário não identificado')
    try {
      await fetch(`${API_FLASK_URL}/${acao}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, userId }),
        credentials: 'include',
      })
      atualizarStatus()
    } catch (err) {
      console.error('Erro no controle:', err)
    }
  }

  if (loading) return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#0F172A] to-[#1E3A8A]">
      <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
    </div>
  )
  if (!authenticated) return null

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6 overflow-auto">
      <div className="w-full max-w-md bg-blue-50 p-10 rounded-2xl shadow-md text-gray-900 flex flex-col gap-6">
        <h1 className="text-3xl font-semibold text-center">📤 Disparo de Mensagens</h1>
        <div className="text-center font-medium text-gray-700">
          Créditos disponíveis: <span className="font-bold">{creditos}</span>
        </div>

        <div className="space-y-4 flex-grow overflow-auto">
          {/* Sessão */}
          <div>
            <label className="block font-medium text-gray-700 mb-1">Sessão:</label>
            <select
              className="w-full border border-gray-300 px-3 py-2 rounded shadow-sm bg-white text-gray-900"
              value={sessionId}
              onChange={e => setSessionId(e.target.value)}
            >
              <option value="">Selecione uma sessão</option>
              {sessions.map(s => (
                <option key={s.sessionId} value={s.sessionId}>
                  {s.sessionId} {s.connected ? '(Conectado)' : '(Desconectado)'}
                </option>
              ))}
            </select>
          </div>

          {/* Atualizar Logs Manual */}
          <div className="flex justify-end">
            <button
              className="flex items-center gap-2 bg-gray-300 hover:bg-gray-400 text-gray-900 px-3 py-1 rounded"
              onClick={() => atualizarStatus()}
            >
              <RefreshCw className="w-4 h-4" /> Atualizar Logs
            </button>
          </div>

          {/* Campanha */}
          <div>
            <label className="block font-medium text-gray-700 mb-1">Campanha:</label>
            <select
              className="w-full border border-gray-300 px-3 py-2 rounded shadow-sm bg-white text-gray-900"
              value={campanha}
              onChange={e => setCampanha(e.target.value)}
            >
              <option value="">Selecione uma campanha</option>
              {campanhas.map(c => (
                <option key={c.id} value={c.nome}>{c.nome} - {c.descricao || 'Sem descrição'}</option>
              ))}
            </select>
          </div>

          {/* Mensagem campanha */}
          <textarea
            rows={4}
            placeholder="Mensagem da campanha"
            value={mensagemCampanha}
            onChange={e => setMensagemCampanha(e.target.value)}
            className="w-full border border-gray-300 px-3 py-2 rounded shadow-sm bg-white text-gray-900"
          />

          {/* Intervalo */}
          <input
            type="number"
            min={1}
            value={intervalo}
            onChange={e => setIntervalo(Number(e.target.value))}
            className="w-full border border-gray-300 px-3 py-2 rounded shadow-sm bg-white text-gray-900"
          />

          {/* Botão enviar campanha */}
          <button
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded shadow-md"
            onClick={e => { e.preventDefault(); enviarCampanha() }}
          >
            🚀 Enviar Campanha
          </button>

          <hr className="my-6" />

          {/* Mensagem única */}
          <input
            type="text"
            placeholder="Número (com DDD)"
            value={numero}
            onChange={e => setNumero(e.target.value)}
            className="w-full border border-gray-300 px-3 py-2 rounded shadow-sm bg-white text-gray-900 mb-2"
          />
          <textarea
            rows={3}
            placeholder="Mensagem"
            value={mensagem}
            onChange={e => setMensagem(e.target.value)}
            className="w-full border border-gray-300 px-3 py-2 rounded shadow-sm bg-white text-gray-900 mb-2"
          />
          <button
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded shadow-md"
            onClick={e => { e.preventDefault(); enviarUnico() }}
          >
            🚀 Enviar Mensagem Única
          </button>

          {/* Controles */}
          <div className="border-t border-gray-300 pt-4">
            <div className="flex flex-wrap gap-2">
              <button className="bg-yellow-500 text-white px-4 py-2 rounded" onClick={() => enviarControle('pausar')}>⏸ Pausar</button>
              <button className="bg-blue-500 text-white px-4 py-2 rounded" onClick={() => enviarControle('continuar')}>▶ Continuar</button>
              <button className="bg-red-600 text-white px-4 py-2 rounded" onClick={() => enviarControle('parar')}>🛑 Parar</button>
            </div>
          </div>

          {/* Logs */}
          <div className="border-t border-gray-300 pt-4 flex flex-col">
            <h2 className="font-semibold mb-2">📄 Logs</h2>
            <div className="bg-gray-100 border border-gray-300 p-3 rounded h-40 overflow-y-auto whitespace-pre-wrap text-sm font-mono">
              {logs}
            </div>
            <div className="mt-3">
              <div className="h-3 bg-gray-300 rounded">
                <div className="bg-green-600 h-3 rounded" style={{ width: `${progresso}%` }} />
              </div>
              <div className="text-sm text-gray-600 mt-1">{progresso}% concluído</div>
              <div className="flex gap-4 text-sm mt-2">
                <div>✅ Sucesso: {sucesso}</div>
                <div>❌ Erros: {erro}</div>
                <div className="font-semibold">Status: {status}</div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
