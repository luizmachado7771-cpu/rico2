"use client";

import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import axios from "axios";
import QRCode from "qrcode";
import useAuth from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function ConectarPage() {
  const router = useRouter();
  const { loading, authenticated, user } = useAuth();

  const [sessionId, setSessionId] = useState("");
  const [tipo, setTipo] = useState("qrcode");
  const [numero, setNumero] = useState("");
  const [qrString, setQrString] = useState("");
  const [qrImage, setQrImage] = useState("");
  const [codigo, setCodigo] = useState("");
  const [conectando, setConectando] = useState(false);
  const [log, setLog] = useState("");
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!qrString) {
      setQrImage("");
      return;
    }
    QRCode.toDataURL(qrString)
      .then((url) => setQrImage(url))
      .catch((err) => {
        console.error("Erro ao gerar QR code:", err);
        setQrImage("");
      });
  }, [qrString]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Função para ficar buscando o QR no servidor Baileys
  const startQrPolling = (sessionId: string) => {
    intervalRef.current = setInterval(async () => {
      try {
        const res = await axios.get(`http://localhost:4000/qr-code/${sessionId}`);
        const { qr } = res.data;

        if (qr) {
          setQrString(qr);
        } else {
          setQrString("");
          clearInterval(intervalRef.current!);
          intervalRef.current = null;
          setLog(`${sessionId} conectado!`);

          setTimeout(() => {
            setSessionId("");
            setNumero("");
            setQrString("");
            setCodigo("");
            setLog("");
          }, 10000);
        }
      } catch (err) {
        console.error("Erro ao buscar QR code:", err);
      }
    }, 2000);
  };

  const conectar = async () => {
    if (!sessionId) return alert("Informe o ID da sessão");
    if (tipo === "numero" && !numero) return alert("Informe o número");
    if (!user || !user.user_id) return alert("Usuário não autenticado");

    setConectando(true);
    setQrString("");
    setCodigo("");
    setLog("");

    try {
      const response = await axios.post("http://localhost:4000/start-session", {
        sessionId,
        pairingMethod: tipo === "qrcode" ? "qr" : "code",
        number: numero,
        userId: user.user_id, // envia userId sem token
      });

      setLog(response.data.message || "");

      if (tipo === "qrcode") {
        startQrPolling(sessionId);
      } else if (tipo === "numero") {
        const res = await axios.get(`http://localhost:4000/pairing-code/${sessionId}`);
        setCodigo(res.data.code || "");
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Erro ao conectar");
      console.error(err);
    } finally {
      setConectando(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#0F172A] to-[#1E3A8A]">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!authenticated) {
    router.push("/login");
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6 overflow-hidden">
      <div className="w-full max-w-md bg-blue-50 p-10 rounded-2xl shadow-md text-gray-900 flex flex-col gap-6">
        <h1 className="text-3xl font-semibold text-center">Conectar WhatsApp</h1>

        <div className="space-y-4 flex-grow">
          <div>
            <Label htmlFor="sessionId" className="text-gray-700">
              ID da Sessão
            </Label>
            <Input
              id="sessionId"
              placeholder="Ex: sessao_01"
              className="mt-1 placeholder:text-gray-400 text-gray-900 bg-white border border-gray-300 shadow-sm"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              disabled={conectando}
            />
          </div>

          <div>
            <Label className="text-gray-700">Tipo de Conexão</Label>
            <RadioGroup
              value={tipo}
              className="flex gap-4 mt-2"
              onValueChange={setTipo}
              disabled={conectando}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="qrcode" id="qrcode" />
                <Label htmlFor="qrcode">QR Code</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="numero" id="numero" />
                <Label htmlFor="numero">Código Numérico</Label>
              </div>
            </RadioGroup>
          </div>

          {tipo === "numero" && (
            <div>
              <Label htmlFor="numero" className="text-gray-700">
                Número (com DDI e DDD)
              </Label>
              <Input
                id="numero"
                placeholder="Ex: 5599999999999"
                className="mt-1 placeholder:text-gray-400 text-gray-900 bg-white border border-gray-300 shadow-sm"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                disabled={conectando}
              />
            </div>
          )}
        </div>

        <Button
          onClick={conectar}
          disabled={conectando}
          className="w-full bg-blue-600 hover:bg-blue-700 transition-colors text-white font-semibold shadow-md"
        >
          {conectando ? "Conectando..." : "Conectar"}
        </Button>

        {qrImage && tipo === "qrcode" && (
          <div className="flex justify-center">
            <img
              src={qrImage}
              alt="QR Code"
              className="mt-4 max-w-xs rounded-lg shadow-md"
            />
          </div>
        )}

        {codigo && tipo === "numero" && (
          <div className="mt-4 text-center text-lg font-mono text-gray-800">
            Código: <span className="font-bold">{codigo}</span>
          </div>
        )}

        {log && (
          <div className="mt-4 text-center text-green-600 font-semibold">{log}</div>
        )}
      </div>
    </div>
  );
}