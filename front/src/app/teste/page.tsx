"use client";

import { useEffect, useState } from "react";

interface Session {
  id: number;
  name: string;
}

export default function WaManager() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [newSessionName, setNewSessionName] = useState<string>("");
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [messageNumber, setMessageNumber] = useState<string>("");
  const [messageText, setMessageText] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const API_BASE = "http://localhost:8000/api";

  async function fetchSessions() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wa/sessions`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Erro ao carregar sessões");
      const data = await res.json();
      setSessions(data.sessions || data); // Se a resposta for array direto ou dentro de .sessions
    } catch (error: unknown) {
      if (error instanceof Error) alert(error.message);
      else alert("Erro desconhecido");
    }
    setLoading(false);
  }

  async function createSession() {
    if (!newSessionName.trim()) {
      alert("Informe um nome para a sessão");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/sessions`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newSessionName.trim() }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Erro ao criar sessão");
      }
      alert("Sessão criada! Atualize para ver QR Code");
      setNewSessionName("");
      await fetchSessions();
    } catch (error: unknown) {
      if (error instanceof Error) alert(error.message);
      else alert("Erro desconhecido");
    }
    setLoading(false);
  }

  async function fetchQRCodeAndCode(sessionId: number) {
    setLoading(true);
    try {
      const [qrRes, codeRes] = await Promise.all([
        fetch(`${API_BASE}/wa/qr-code/${sessionId}`, { credentials: "include" }),
        fetch(`${API_BASE}/wa/pairing-code/${sessionId}`, { credentials: "include" }),
      ]);

      if (!qrRes.ok || !codeRes.ok) throw new Error("Erro ao buscar QR Code ou Código");

      const qrData = await qrRes.json();
      const codeData = await codeRes.json();

      setQrCode(qrData.qr || null);
      setPairingCode(codeData.code || null);
      setSelectedSession(sessionId);
    } catch (error: unknown) {
      if (error instanceof Error) alert(error.message);
      else alert("Erro desconhecido");
    }
    setLoading(false);
  }

  async function sendMessage() {
    if (selectedSession === null) {
      alert("Selecione uma sessão");
      return;
    }
    if (!messageNumber.trim() || !messageText.trim()) {
      alert("Preencha número e mensagem");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wa/send-message`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: selectedSession,
          number: messageNumber.trim(),
          message: messageText.trim(),
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Erro ao enviar mensagem");
      }
      alert("Mensagem enviada!");
      setMessageNumber("");
      setMessageText("");
    } catch (error: unknown) {
      if (error instanceof Error) alert(error.message);
      else alert("Erro desconhecido");
    }
    setLoading(false);
  }

  async function disconnectSession(sessionId: number) {
    if (!window.confirm("Confirma desconectar sessão?")) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wa/disconnect`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Erro ao desconectar");
      }
      alert("Sessão desconectada");
      await fetchSessions();
      if (selectedSession === sessionId) {
        setSelectedSession(null);
        setQrCode(null);
        setPairingCode(null);
      }
    } catch (error: unknown) {
      if (error instanceof Error) alert(error.message);
      else alert("Erro desconhecido");
    }
    setLoading(false);
  }

  async function removeSession(sessionId: number) {
    if (!window.confirm("Confirma excluir sessão?")) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wa/remove-session`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Erro ao remover sessão");
      }
      alert("Sessão removida");
      await fetchSessions();
      if (selectedSession === sessionId) {
        setSelectedSession(null);
        setQrCode(null);
        setPairingCode(null);
      }
    } catch (error: unknown) {
      if (error instanceof Error) alert(error.message);
      else alert("Erro desconhecido");
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchSessions();
  }, []);

  return (
    <div style={{ padding: 20, maxWidth: 700, margin: "auto", fontFamily: "Arial, sans-serif" }}>
      <h1>Gerenciador WhatsApp (Baileys + FastAPI)</h1>

      <section style={{ marginBottom: 20 }}>
        <h2>Criar nova sessão</h2>
        <input
          type="text"
          placeholder="Nome da sessão"
          value={newSessionName}
          onChange={(e) => setNewSessionName(e.target.value)}
          disabled={loading}
          style={{ padding: 8, width: "70%", marginRight: 10 }}
        />
        <button onClick={createSession} disabled={loading} style={{ padding: "8px 16px" }}>
          Criar
        </button>
      </section>

      <section style={{ marginBottom: 20 }}>
        <h2>Sessões ativas</h2>
        {loading && <p>Carregando...</p>}
        {!loading && sessions.length === 0 && <p>Nenhuma sessão encontrada</p>}
        <ul>
          {sessions.map((s) => (
            <li key={s.id} style={{ marginBottom: 8 }}>
              <b>{s.name}</b>{" "}
              <button onClick={() => fetchQRCodeAndCode(s.id)} disabled={loading} style={{ marginLeft: 5 }}>
                Ver QR Code / Código
              </button>
              <button onClick={() => disconnectSession(s.id)} disabled={loading} style={{ marginLeft: 5 }}>
                Desconectar
              </button>
              <button onClick={() => removeSession(s.id)} disabled={loading} style={{ marginLeft: 5 }}>
                Excluir
              </button>
            </li>
          ))}
        </ul>
      </section>

      {selectedSession !== null && (
        <section style={{ marginTop: 20 }}>
          <h2>Detalhes da sessão: {selectedSession}</h2>
          {qrCode && (
            <div>
              <h3>QR Code</h3>
              <img src={qrCode} alt="QR Code para parear" width={250} height={250} />
            </div>
          )}
          {pairingCode && (
            <div>
              <h3>Código de pareamento</h3>
              <p style={{ fontSize: "2em", fontWeight: "bold" }}>{pairingCode}</p>
            </div>
          )}

          <h3>Enviar mensagem</h3>
          <input
            type="text"
            placeholder="Número (ex: 5511999999999)"
            value={messageNumber}
            onChange={(e) => setMessageNumber(e.target.value)}
            disabled={loading}
            style={{ padding: 8, width: "100%", marginBottom: 10 }}
          />
          <textarea
            placeholder="Mensagem"
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            disabled={loading}
            rows={4}
            style={{ width: "100%", padding: 8, marginBottom: 10 }}
          />
          <button onClick={sendMessage} disabled={loading} style={{ padding: "8px 16px" }}>
            Enviar mensagem
          </button>
        </section>
      )}
    </div>
  );
}
