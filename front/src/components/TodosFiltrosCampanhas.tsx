'use client'

import React, { useEffect, useState } from 'react'
import { Loader2, Trash2, Download } from 'lucide-react'

const API_FASTAPI_URL = 'http://localhost:8000'

interface FiltroCampanha {
  id: number
  user_id: number
  nome_campanha: string
  filtros: Record<string, any>
  created_at: string
}

export default function FiltrosCampanhas() {
  const [filtros, setFiltros] = useState<FiltroCampanha[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingAction, setLoadingAction] = useState<number | null>(null) // ID do filtro em ação

  useEffect(() => {
    carregarFiltros()
  }, [])

  async function carregarFiltros() {
    setLoading(true)
    try {
      const res = await fetch(`${API_FASTAPI_URL}/api/filtros-campanhas`, { credentials: 'include' })
      const data = await res.json()
      setFiltros(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Erro ao carregar filtros:', err)
      setFiltros([])
    }
    setLoading(false)
  }

  async function handleBaixar(filtro: FiltroCampanha) {
    const blob = new Blob([JSON.stringify(filtro.filtros, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filtro.nome_campanha}_filtros.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleExcluir(filtroId: number) {
    if (!window.confirm('Deseja realmente excluir este filtro?')) return
    setLoadingAction(filtroId)
    try {
      const res = await fetch(`${API_FASTAPI_URL}/api/filtros-campanhas/${filtroId}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!res.ok) throw new Error('Erro ao excluir')
      carregarFiltros()
    } catch (err) {
      console.error(err)
      alert('Erro ao excluir filtro')
    }
    setLoadingAction(null)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    )
  }

  if (filtros.length === 0) {
    return <p className="text-center text-gray-500">Nenhum filtro encontrado.</p>
  }

  return (
    <div className="space-y-4 p-4">
      {filtros.map((filtro) => (
        <div
          key={filtro.id}
          className="flex justify-between items-center border border-gray-300 rounded-lg p-4 shadow-sm bg-white hover:shadow-md transition"
        >
          <div>
            <h3 className="font-semibold text-lg">{filtro.nome_campanha}</h3>
            <p className="text-sm text-gray-500">Usuário ID: {filtro.user_id}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleBaixar(filtro)}
              className="flex items-center gap-1 px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded"
            >
              <Download size={16} /> Baixar
            </button>
            <button
              onClick={() => handleExcluir(filtro.id)}
              disabled={loadingAction === filtro.id}
              className="flex items-center gap-1 px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded"
            >
              <Trash2 size={16} /> {loadingAction === filtro.id ? 'Excluindo...' : 'Excluir'}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
