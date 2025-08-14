'use client'

import { useRouter } from 'next/navigation'
import { ReactNode, useEffect } from 'react'
import  useAuth  from '@/hooks/useAuth'

interface AuthWrapperProps {
  children: ReactNode
}

export default function AuthWrapper({ children }: AuthWrapperProps) {
  const router = useRouter()
  const { loading, authenticated } = useAuth()

  useEffect(() => {
    if (!loading && !authenticated) {
      router.push('/login')
    }
  }, [loading, authenticated, router])

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p>Carregando...</p>
      </div>
    )
  }

  if (!authenticated) {
    return null
  }

  return <>{children}</>
}