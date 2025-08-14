const { makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

const sessions = {};
const SESSIONS_DIR = '.';
const SESSION_FILE_NAME = 'session.json';

const MAX_RECONNECT_ATTEMPTS = 3; // Limite de 3 tentativas
const RECONNECT_BASE_DELAY = 5000; // 5 segundos base + 1s extra
const MAX_SESSIONS_PER_USER = 5;

// ---------------- FUNÇÕES ---------------- //

async function createSession(sessionId, userId, pairingMethod = 'qr', pairingNumber = '') {
    const authPath = `auth_info_baileys_${sessionId}`;
    const sessionFilePath = path.join(authPath, SESSION_FILE_NAME);

    sessions[sessionId] = sessions[sessionId] || {
        sock: null,
        userId,
        pairingMethod,
        pairingNumber,
        isConnected: false,
        lastCode: '',
        lastQr: '',
        manuallyDisconnected: false,
        codeRequested: false,
        reconnectAttempts: 0,
        reconnecting: false,
        isPairing: false, // indica se a sessão está em pareamento
    };

    try {
        if (!fs.existsSync(authPath)) fs.mkdirSync(authPath);
        fs.writeFileSync(sessionFilePath, JSON.stringify({ userId, pairingMethod, pairingNumber }, null, 2), 'utf-8');
        console.log(`💾 userId salvo para sessão ${sessionId} antes do QR code`);
    } catch (err) {
        console.error(`Erro ao salvar userId para sessão ${sessionId}:`, err);
    }

    const { state, saveCreds } = await useMultiFileAuthState(authPath);
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({ version, auth: state, printQRInTerminal: false });

    sessions[sessionId].sock = sock;
    sessions[sessionId].isConnected = false;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, qr } = update;

        if (connection === 'connecting') console.log(`🔄 Conectando (${sessionId})...`);

        // Pareamento
        if (pairingMethod === 'qr' && qr && !sessions[sessionId].isPairing) {
            sessions[sessionId].isPairing = true;
            sessions[sessionId].lastQr = qr;
            console.log(`📸 QR gerado (${sessionId}). Escaneie com o WhatsApp`);
        }

        if (pairingMethod === 'code' && !sessions[sessionId].codeRequested && !sessions[sessionId].isPairing) {
            sessions[sessionId].isPairing = true;
            sessions[sessionId].codeRequested = true;
            try {
                const code = await sock.requestPairingCode(pairingNumber);
                sessions[sessionId].lastCode = code;
                console.log(`📱 Código de pareamento (${sessionId}): ${code}`);
            } catch (err) {
                console.error(`Erro ao gerar código (${sessionId}):`, err);
            }
        }

        // Conexão aberta
        if (connection === 'open') {
            sessions[sessionId].isConnected = true;
            sessions[sessionId].manuallyDisconnected = false;
            sessions[sessionId].reconnectAttempts = 0;
            sessions[sessionId].reconnecting = false;
            sessions[sessionId].isPairing = false; // liberado o pareamento
            console.log(`✅ Sessão ${sessionId} conectada`);

            try {
                fs.writeFileSync(sessionFilePath, JSON.stringify({ userId, pairingMethod, pairingNumber }, null, 2), 'utf-8');
                console.log(`💾 Dados de pareamento confirmados para sessão ${sessionId}`);
            } catch (err) {
                console.error(`Erro ao salvar dados de pareamento para sessão ${sessionId}:`, err);
            }
        }

        // Conexão fechada
        else if (connection === 'close') {
            sessions[sessionId].isConnected = false;
            console.log(`❌ Conexão perdida (${sessionId})`);

            if (!sessions[sessionId].manuallyDisconnected) {
                reconnectSession(sessionId);
            }
        }
    });
}

function reconnectSession(sessionId) {
    const session = sessions[sessionId];
    if (!session) return;

    if (session.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
        console.log(`⚠️ Limite de tentativas atingido para sessão ${sessionId}. Não reconectar.`);
        return;
    }

    if (session.reconnecting) return;
    if (session.isPairing) return; // Não reconectar se a própria sessão estiver em pareamento

    session.reconnecting = true;
    const delay = RECONNECT_BASE_DELAY * Math.pow(2, session.reconnectAttempts) + 1000; // +1s extra
    console.log(`🔁 Tentando reconectar sessão ${sessionId} em ${delay / 1000}s (tentativa ${session.reconnectAttempts + 1})`);

    setTimeout(async () => {
        session.reconnectAttempts++;
        session.reconnecting = false;

        try {
            await createSession(sessionId, session.userId, session.pairingMethod, session.pairingNumber);
        } catch (err) {
            console.error(`Erro ao reconectar sessão ${sessionId}:`, err);
        }
    }, delay);
}

// Carrega sessões salvas
async function loadSavedSessions() {
    const files = fs.readdirSync(SESSIONS_DIR);
    const authDirs = files.filter(f => f.startsWith('auth_info_baileys_') && fs.lstatSync(f).isDirectory());

    for (const dir of authDirs) {
        const sessionId = dir.replace('auth_info_baileys_', '');
        const sessionFilePath = path.join(dir, SESSION_FILE_NAME);

        let pairingMethod = 'qr';
        let pairingNumber = '';
        let userId = null;

        try {
            if (fs.existsSync(sessionFilePath)) {
                const data = fs.readFileSync(sessionFilePath, 'utf-8');
                const json = JSON.parse(data);
                if (json.pairingMethod) pairingMethod = json.pairingMethod;
                if (json.pairingNumber) pairingNumber = json.pairingNumber;
                if (json.userId) userId = json.userId;
            }
        } catch (err) {
            console.warn(`Não foi possível ler dados da sessão ${sessionId}:`, err.message);
        }

        if (!userId) {
            console.log(`⚠️ Sessão ${sessionId} ignorada: sem userId definido`);
            continue;
        }

        console.log(`🔄 Carregando sessão salva: ${sessionId} com método: ${pairingMethod}, número: ${pairingNumber}, usuário: ${userId}`);

        try {
            await createSession(sessionId, userId, pairingMethod, pairingNumber);
        } catch (err) {
            console.error(`Erro ao carregar sessão ${sessionId}:`, err);
        }
    }
}

function countUserSessions(userId) {
    return Object.values(sessions).filter(s => s.userId === userId).length;
}

// ---------------- ROTAS ---------------- //

app.post('/start-session', async (req, res) => {
    const { sessionId, pairingMethod = 'qr', number = '', userId } = req.body;

    if (!sessionId) return res.status(400).json({ error: 'sessionId é obrigatório.' });
    if (!userId) return res.status(400).json({ error: 'userId é obrigatório.' });
    if (pairingMethod === 'code' && !number) return res.status(400).json({ error: 'Número é obrigatório para método code.' });

    try {
        const currentSessions = countUserSessions(userId);
        if (currentSessions >= MAX_SESSIONS_PER_USER) {
            return res.status(403).json({ error: `Limite de sessões atingido (${MAX_SESSIONS_PER_USER}).` });
        }

        await createSession(sessionId, userId, pairingMethod, number);
        res.json({ success: true, message: `Sessão ${sessionId} iniciada para usuário ${userId} com método ${pairingMethod}.` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erro ao iniciar sessão.' });
    }
});

app.get('/sessions', (req, res) => {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ error: 'userId é obrigatório.' });

    const userSessions = Object.entries(sessions)
        .filter(([_, s]) => s.userId == userId)
        .map(([id, s]) => ({
            sessionId: id,
            connected: s.isConnected,
            pairingCode: s.lastCode || null,
            qr: s.lastQr || null,
        }));

    res.json(userSessions);
});

app.get('/refresh-sessions', (req, res) => {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ error: 'userId é obrigatório.' });

    const refreshedSessions = Object.entries(sessions)
        .filter(([_, s]) => s.userId === userId)
        .map(([id, s]) => ({
            sessionId: id,
            connected: s.isConnected,
            qr: s.lastQr || null,
            pairingCode: s.lastCode || null,
        }));

    res.json(refreshedSessions);
});

app.post('/disconnect', async (req, res) => {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId é obrigatório.' });

    const session = sessions[sessionId];
    if (!session) return res.status(404).json({ error: 'Sessão não encontrada.' });

    try {
        session.manuallyDisconnected = true;
        await session.sock.logout();
        session.isConnected = false;
        delete sessions[sessionId];
        res.json({ success: true, message: `Sessão ${sessionId} desconectada.` });
    } catch (err) {
        console.error('Erro ao desconectar:', err);
        res.status(500).json({ error: 'Erro ao desconectar.' });
    }
});

app.post('/remove-session', async (req, res) => {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId é obrigatório.' });

    const session = sessions[sessionId];
    const authPath = `auth_info_baileys_${sessionId}`;

    if (session) {
        try {
            session.manuallyDisconnected = true;
            await session.sock.logout();
            delete sessions[sessionId];
        } catch (err) {
            console.error('Erro ao remover sessão:', err);
        }
    }

    try {
        fs.rmSync(authPath, { recursive: true, force: true });
        res.json({ success: true, message: `Sessão ${sessionId} removida.` });
    } catch (err) {
        console.error('Erro ao remover sessão:', err);
        res.status(500).json({ error: 'Erro ao remover sessão.' });
    }
});

app.get('/pairing-code/:sessionId', (req, res) => {
    const session = sessions[req.params.sessionId];
    if (!session) return res.status(404).json({ error: 'Sessão não encontrada.' });
    res.json({ code: session.lastCode || null });
});

app.get('/qr-code/:sessionId', (req, res) => {
    const session = sessions[req.params.sessionId];
    if (!session) return res.status(404).json({ error: 'Sessão não encontrada.' });
    res.json({ qr: session.lastQr || null });
});

app.post('/send-message', async (req, res) => {
    const { sessionId, number, message } = req.body;
    const session = sessions[sessionId];

    if (!session || !session.isConnected) return res.status(500).json({ error: 'Sessão inválida ou desconectada.' });
    if (!number || !message) return res.status(400).json({ error: 'Número e mensagem são obrigatórios.' });

    try {
        const jid = number.includes('@s.whatsapp.net') ? number : `${number}@s.whatsapp.net`;
        const [result] = await session.sock.onWhatsApp(jid);

        if (!result?.exists) return res.status(404).json({ error: 'Número não existe no WhatsApp.' });

        await session.sock.sendMessage(result.jid, { text: message });
        res.json({ success: true, message });
    } catch (err) {
        console.error('Erro ao enviar mensagem:', err);
        res.status(500).json({ error: 'Erro ao enviar mensagem.' });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Carrega sessões salvas ao iniciar
loadSavedSessions();

const PORT = 4000;
app.listen(PORT, () => console.log(`🚀 API rodando em http://localhost:${PORT}`));
