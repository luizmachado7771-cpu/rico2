'use client'

import { useState, useEffect } from 'react'

const API_FASTAPI_URL = 'http://localhost:8000'

interface User {
  user_id: number
  name: string
}

interface Props {
  onSelectUser: (user: User | null) => void
}

export default function UserSelector({ onSelectUser }: Props) {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedUserId, setSelectedUserId] = useState<number | ''>('')

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch(`${API_FASTAPI_URL}/api/users`, {
          credentials: 'include',
        })
        if (!res.ok) throw new Error('Erro ao buscar usuários')
        const data: User[] = await res.json()
        setUsers(data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchUsers()
  }, [])

  const handleSelect = (userId: string) => {
    setSelectedUserId(userId === '' ? '' : parseInt(userId))
    const user = users.find(u => u.user_id === parseInt(userId))
    onSelectUser(user || null)
  }

  if (loading) return <p>Carregando usuários...</p>
  if (error) return <p>Erro: {error}</p>
  if (users.length === 0) return <p>Nenhum usuário encontrado.</p>

  return (
    <div>
      <label className="block font-semibold text-gray-700 mb-2">Selecione um usuário</label>
      <select
        value={selectedUserId}
        onChange={(e) => handleSelect(e.target.value)}
        className="w-full border border-gray-300 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
      >
        <option value="">-- Selecione --</option>
        {users.map(user => (
          <option key={user.user_id} value={user.user_id}>
            {user.name} (ID: {user.user_id})
          </option>
        ))}
      </select>
    </div>
  )
}
