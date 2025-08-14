"use client";
import React, { ReactNode } from "react";
import useAuth from "@/hooks/useAuth";
import { useRouter } from "next/navigation";

interface SidebarWrapperProps {
  children: ReactNode;
}

export default function SidebarWrapper({ children }: SidebarWrapperProps) {
  const { loading, user, logout } = useAuth();
  const router = useRouter();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        Carregando...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col p-4 justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-6 text-center">Painel WhatsApp</h1>
          <nav className="flex flex-col space-y-3">
            <a href="/home" className="hover:bg-gray-800 p-2 rounded font-semibold">
              Home
            </a>

            <a href="/conectar" className="hover:bg-gray-800 p-2 rounded">
              Conectar sessão nova
            </a>

            <a href="/disparo" className="hover:bg-gray-800 p-2 rounded">
              Disparar mensagem
            </a>

            <a href="/sessoes" className="hover:bg-gray-800 p-2 rounded">
              Sessões ativas
            </a>

            {user?.role === "admin" && (
              <a href="/configurar-envio" className="hover:bg-gray-800 p-2 rounded">
                Configurar envio
              </a>
            )}

            <a href="/criar-campanha" className="hover:bg-gray-800 p-2 rounded">
              Criar Campanha
            </a>
          </nav>
        </div>

        {/* Logout Button */}
        <div className="mt-6">
          <button
            onClick={logout}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded transition"
          >
            Sair
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 bg-gray-100 overflow-y-auto">{children}</main>
    </div>
  );
}
