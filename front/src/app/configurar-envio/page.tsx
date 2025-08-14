'use client'

import React, { useState, useEffect } from 'react'
import useAuth from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import UserSelector from '@/components/UserSelector'
import TodosFiltrosCampanhas from '@/components/TodosFiltrosCampanhas'

const API_FLASK_URL = 'http://localhost:5000'

export default function ConfigurarEnvioPage() {
  const router = useRouter()
  const { loading, authenticated, user } = useAuth()

  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [selectedUser, setSelectedUser] = useState<{ user_id: number; name: string } | null>(null)
  const [campanhas, setCampanhas] = useState<any[]>([])
  const [loadingCampanha, setLoadingCampanha] = useState(false)

  useEffect(() => {
    if (!loading && (!authenticated || user?.role !== 'admin')) {
      router.replace('/login')
    }
  }, [loading, authenticated, user, router])

  useEffect(() => {
    if (authenticated && user?.role === 'admin' && selectedUser) {
      carregarCampanhas(selectedUser.user_id)
    }
  }, [authenticated, user, selectedUser])

  // ----------------- CARREGAR CAMPANHAS ----------------- //
  async function carregarCampanhas(userId: number) {
    try {
      const res = await fetch(`${API_FLASK_URL}/campanhas?userId=${userId}`)
      const data = await res.json()
      setCampanhas(Array.isArray(data.campanhas) ? data.campanhas : [])
    } catch (error) {
      console.error('Erro ao carregar campanhas:', error)
      setCampanhas([])
    }
  }

  // ----------------- CRIAR CAMPANHA ----------------- //
  async function handleCriarCampanha() {
    if (!nome.trim() || !descricao.trim() || !arquivo || !selectedUser) {
      alert('Preencha todos os campos, selecione um arquivo e um usuário.')
      return
    }

    setLoadingCampanha(true)
    try {
      const formData = new FormData()
      formData.append('nome', nome.trim())
      formData.append('descricao', descricao.trim())
      formData.append('arquivo', arquivo)
      formData.append('userId', selectedUser.user_id.toString())

      const res = await fetch(`${API_FLASK_URL}/campanhas`, {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()
      if (res.ok) {
        alert(data.mensagem || 'Campanha criada com sucesso!')
        setNome('')
        setDescricao('')
        setArquivo(null)
        carregarCampanhas(selectedUser.user_id)
      } else {
        alert(data.erro || 'Erro ao criar campanha.')
      }
    } catch (error) {
      alert('Erro na requisição.')
      console.error(error)
    }
    setLoadingCampanha(false)
  }

  // ----------------- REMOVER CAMPANHA ----------------- //
  async function handleRemoverCampanha(nomeCampanha: string) {
    if (!window.confirm('Tem certeza que deseja remover esta campanha?')) return
    if (!selectedUser) return

    setLoadingCampanha(true)
    try {
      const res = await fetch(
        `${API_FLASK_URL}/campanhas/${encodeURIComponent(nomeCampanha)}?userId=${selectedUser.user_id}`,
        { method: 'DELETE' }
      )
      const data = await res.json()
      if (res.ok) {
        alert(data.mensagem || 'Campanha removida.')
        carregarCampanhas(selectedUser.user_id)
      } else {
        alert(data.erro || 'Erro ao remover campanha.')
      }
    } catch (error) {
      alert('Erro na requisição.')
      console.error(error)
    }
    setLoadingCampanha(false)
  }

  // ----------------- RENDER ----------------- //
  if (loading || !user) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#0F172A] to-[#1E3A8A]">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    )
  }

  if (!authenticated || user.role !== 'admin') return null

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6 overflow-auto">
      <div className="w-full max-w-3xl bg-blue-50 p-10 rounded-2xl shadow-md text-gray-900 flex flex-col gap-8">
        <h1 className="text-3xl font-semibold text-center">⚙️ Configurar Envio</h1>

        {/* ----------------- CONFIGURAÇÃO DE CAMPANHA ----------------- */}
        <section className="bg-white p-6 rounded-lg shadow space-y-6">
          <UserSelector onSelectUser={setSelectedUser} />

          {selectedUser && (
            <p className="text-sm text-gray-700">
              Usuário selecionado: <span className="font-semibold">{selectedUser.name}</span> (ID: {selectedUser.user_id})
            </p>
          )}

          <div>
            <label className="block font-semibold text-gray-700 mb-2">Nome da campanha</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full border border-gray-300 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Ex: Lista Agosto"
              disabled={loadingCampanha}
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-2">Descrição</label>
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full border border-gray-300 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Ex: Lista de clientes ativos para campanha promocional."
              rows={4}
              disabled={loadingCampanha}
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-2">Arquivo (.txt)</label>
            <input
              type="file"
              accept=".txt"
              onChange={(e) => setArquivo(e.target.files?.[0] || null)}
              className="w-full"
              disabled={loadingCampanha}
            />
          </div>

          <button
            onClick={handleCriarCampanha}
            disabled={loadingCampanha || !selectedUser}
            className={`w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded shadow-md transition ${
              loadingCampanha || !selectedUser ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {loadingCampanha ? 'Criando...' : 'Criar campanha'}
          </button>
        </section>

        {/* ----------------- CAMPANHAS EXISTENTES ----------------- */}
        <section className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-2xl font-semibold mb-4">Campanhas Criadas</h2>

          {campanhas.length === 0 ? (
            <p className="text-gray-500 text-center">Nenhuma campanha criada ainda.</p>
          ) : (
            <ul className="space-y-4 max-h-96 overflow-y-auto">
              {campanhas.map((camp) => (
                <li
                  key={camp.nome}
                  className="border border-gray-300 rounded p-4 flex justify-between items-center bg-gray-50"
                >
                  <div>
                    <p className="font-semibold text-lg">{camp.nome}</p>
                    <p className="text-sm text-gray-600">{camp.descricao}</p>
                    <p className="text-xs text-gray-500">Arquivo: {camp.arquivo}</p>
                    {camp.usada && (
                      <span className="text-red-600 font-semibold text-sm">Já usada</span>
                    )}
                  </div>

                  <button
                    onClick={() => handleRemoverCampanha(camp.nome)}
                    disabled={loadingCampanha}
                    className="text-red-600 hover:underline font-semibold"
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ----------------- FILTROS DE TODOS OS USUÁRIOS ----------------- */}
        <section className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-2xl font-semibold mb-4">Filtros de Campanhas de Todos os Usuários</h2>
          <TodosFiltrosCampanhas />
        </section>
      </div>
    </div>
  )
}
