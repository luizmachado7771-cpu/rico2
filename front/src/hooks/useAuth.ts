"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";

interface Campaign {
  id: number;
  name: string;
}

interface UserData {
  username: string;
  role: "user" | "admin";
  max_sessions: number;
  max_campaigns: number;
  campaigns: Campaign[];
  user_id: number;
  creditos: number;
}

export default function useAuth() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<UserData | null>(null);
  const router = useRouter();

  // Faz a autenticação inicial
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("http://localhost:8000/api/check-auth", {
          credentials: "include",
        });

        if (!res.ok) {
          router.push("/login");
          return;
        }

        const data: UserData = await res.json();
        setUser(data);
        setAuthenticated(true);
      } catch (error) {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    }

    checkAuth();
  }, [router]);

  async function logout() {
    await fetch("http://localhost:8000/api/logout", {
      method: "POST",
      credentials: "include",
    });
    router.push("/login");
  }

  // Atualiza os créditos do usuário
  const atualizarCreditos = useCallback(async () => {
    try {
      const res = await fetch(`http://localhost:8000/api/creditos`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Erro ao buscar créditos");
      const data = await res.json();
      setUser(prev => prev ? { ...prev, creditos: data.creditos } : prev);
    } catch (err) {
      console.error("Erro ao atualizar créditos:", err);
    }
  }, []);

  // Atualização periódica a cada 5s (pode ajustar o intervalo)
  useEffect(() => {
    if (!authenticated) return;
    const interval = setInterval(() => {
      atualizarCreditos();
    }, 5000);
    return () => clearInterval(interval);
  }, [authenticated, atualizarCreditos]);

  return {
    loading,
    authenticated,
    user,
    logout,
    atualizarCreditos,
  };
}
