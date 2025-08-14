from flask import Flask, request, jsonify
from flask_cors import CORS
import threading
import time
import requests
import os
import json

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

API_URL = "http://localhost:4000/send-message"
FASTAPI_URL = "http://localhost:8000/api/descontar-credito-por-user"

CAMPAIGN_FOLDER = "./campanhas"
os.makedirs(CAMPAIGN_FOLDER, exist_ok=True)

PEDIDOS_FOLDER = "./pedidos"
os.makedirs(PEDIDOS_FOLDER, exist_ok=True)

# ----------------- DICIONÁRIOS DE CONTROLE ----------------- #
status_por_usuario_sessao = {}
execucao_por_usuario_sessao = {}
pausa_por_usuario_sessao = {}

# ----------------- STATUS ----------------- #
@app.route("/status/<session_id>/<user_id>", methods=["GET"])
def status(session_id, user_id):
    chave = f"{user_id}_{session_id}"
    return jsonify(status_por_usuario_sessao.get(chave, {}))

# ----------------- CAMPANHAS ----------------- #
def listar_campanhas(user_id=None):
    campanhas = []
    for file in os.listdir(CAMPAIGN_FOLDER):
        if file.endswith(".json"):
            with open(os.path.join(CAMPAIGN_FOLDER, file), "r", encoding="utf-8") as f:
                campanha = json.load(f)
                if user_id is None or campanha.get("userId") == user_id:
                    campanhas.append(campanha)
    return campanhas

def excluir_campanha(nome):
    nome_arquivo = nome.lower().replace(" ", "_")
    json_path = os.path.join(CAMPAIGN_FOLDER, f"{nome_arquivo}.json")
    txt_path = os.path.join(CAMPAIGN_FOLDER, f"{nome_arquivo}.txt")
    if os.path.exists(json_path):
        os.remove(json_path)
    if os.path.exists(txt_path):
        os.remove(txt_path)

@app.route("/campanhas", methods=["GET"])
def get_campanhas():
    user_id = request.args.get("userId")
    if not user_id:
        return jsonify({"erro": "userId é obrigatório"}), 400
    return jsonify({"campanhas": listar_campanhas(user_id)})

@app.route("/campanhas", methods=["POST"])
def criar_campanha():
    nome = request.form.get("nome")
    descricao = request.form.get("descricao")
    arquivo = request.files.get("arquivo")
    user_id = request.form.get("userId")

    if not nome or not descricao or not arquivo or not user_id:
        return jsonify({"erro": "Nome, descrição, arquivo e userId são obrigatórios."}), 400

    nome_arquivo = nome.lower().replace(" ", "_")
    caminho_txt = os.path.join(CAMPAIGN_FOLDER, f"{nome_arquivo}.txt")
    caminho_json = os.path.join(CAMPAIGN_FOLDER, f"{nome_arquivo}.json")

    try:
        arquivo.save(caminho_txt)
        campanha = {
            "nome": nome,
            "descricao": descricao,
            "arquivo": f"{nome_arquivo}.txt",
            "usada": False,
            "userId": user_id
        }
        with open(caminho_json, "w", encoding="utf-8") as f:
            json.dump(campanha, f, ensure_ascii=False, indent=2)
        return jsonify({"status": "ok", "mensagem": f"Campanha '{nome}' criada com sucesso."})
    except Exception as e:
        return jsonify({"erro": str(e)}), 500

@app.route("/campanhas/<nome>", methods=["DELETE"])
def deletar_campanha(nome):
    try:
        excluir_campanha(nome)
        return jsonify({"status": "ok", "mensagem": f"Campanha '{nome}' excluída."})
    except Exception as e:
        return jsonify({"erro": str(e)}), 500

# ----------------- FUNÇÃO PARA DESCONTAR CRÉDITOS ----------------- #
def enviar_credito(user_id, cookies, quantidade=1):
    try:
        headers = {"Content-Type": "application/json"}
        r = requests.post(f"{FASTAPI_URL}/{user_id}", cookies=cookies, headers=headers)
        if r.status_code not in [200, 201]:
            print(f"⚠️ Falha ao descontar créditos: {r.status_code} | {r.text}")
            return False
        else:
            print(f"✅ Créditos restantes: {r.json().get('creditos_restantes')}")
            return True
    except Exception as e:
        print(f"❌ Erro ao descontar créditos: {e}")
        return False

# ----------------- ENVIO CAMPANHA ----------------- #
@app.route("/enviar_campanha", methods=["POST"])
def enviar_campanha():
    data = request.get_json()
    if not data:
        return jsonify({"erro": "JSON esperado no corpo da requisição."}), 400

    mensagem_modelo = data.get("mensagem", "")
    session_id = data.get("sessionId")
    campanha_nome = data.get("campanha")
    user_id = data.get("userId")
    intervalo = int(data.get("intervalo", 30))

    if not session_id or not campanha_nome or not user_id:
        return jsonify({"erro": "sessionId, campanha e userId são obrigatórios."}), 400

    chave = f"{user_id}_{session_id}"
    cookies = request.cookies

    if execucao_por_usuario_sessao.get(chave, False):
        return jsonify({"erro": f"Já existe um envio em andamento para a sessão {session_id} do usuário {user_id}."}), 400

    caminho_json = os.path.join(CAMPAIGN_FOLDER, f"{campanha_nome.lower().replace(' ', '_')}.json")
    if not os.path.exists(caminho_json):
        return jsonify({"erro": f"Campanha '{campanha_nome}' não encontrada."}), 404

    with open(caminho_json, "r", encoding="utf-8") as f:
        campanha = json.load(f)

    caminho_txt = os.path.join(CAMPAIGN_FOLDER, campanha["arquivo"])
    if not os.path.exists(caminho_txt):
        return jsonify({"erro": f"Arquivo da campanha '{campanha_nome}' não encontrado."}), 404

    with open(caminho_txt, "r", encoding="utf-8") as f:
        conteudo = f.read().splitlines()

    execucao_por_usuario_sessao[chave] = True
    pausa_por_usuario_sessao[chave] = False
    status_por_usuario_sessao[chave] = {
        "logs": [],
        "sucesso": 0,
        "erros": 0,
        "progresso": 0,
        "total": len(conteudo),
        "status": "▶️ Enviando"
    }

    def enviar_linha(i, linha):
        if not execucao_por_usuario_sessao[chave]:
            status_por_usuario_sessao[chave]["logs"].append(f"🛑 Envio interrompido.")
            return

        while pausa_por_usuario_sessao[chave]:
            status_por_usuario_sessao[chave]["status"] = "⏸ Pausado"
            time.sleep(1)

        linha = linha.strip()
        if not linha or ";" not in linha:
            status_por_usuario_sessao[chave]["logs"].append(f"⚠️ [{i}] Ignorada: linha mal formatada.")
            return

        try:
            cpf, nome, telefone = [x.strip() for x in linha.split(";")]
            if not telefone.startswith("55"):
                telefone = "55" + telefone
            if len(telefone) < 13:
                status_por_usuario_sessao[chave]["logs"].append(f"⚠️ [{i}] Telefone inválido: {telefone}")
                return

            mensagem_envio = mensagem_modelo.replace("{nome}", nome).replace("{cpf}", cpf)
            payload = {
                "sessionId": session_id,
                "number": telefone,
                "message": mensagem_envio,
                "userId": user_id
            }
            headers = {"Content-Type": "application/json"}

            status_por_usuario_sessao[chave]["logs"].append(f"📤 [{i}] Enviando para {nome} ({telefone})...")
            response = requests.post(API_URL, json=payload, headers=headers)

            if response.status_code in [200, 201]:
                status_por_usuario_sessao[chave]["logs"].append(f"✅ [{i}] Enviado para {telefone}")
                status_por_usuario_sessao[chave]["sucesso"] += 1
                enviar_credito(user_id, cookies, quantidade=1)
            else:
                status_por_usuario_sessao[chave]["logs"].append(f"❌ [{i}] Falha {telefone} | {response.status_code}")
                status_por_usuario_sessao[chave]["erros"] += 1

        except Exception as e:
            status_por_usuario_sessao[chave]["logs"].append(f"❌ [{i}] Erro: {str(e)}")
            status_por_usuario_sessao[chave]["erros"] += 1

        status_por_usuario_sessao[chave]["progresso"] = int((status_por_usuario_sessao[chave]["sucesso"] + status_por_usuario_sessao[chave]["erros"]) / len(conteudo) * 100)
        status_por_usuario_sessao[chave]["logs"].append(f"⏳ Aguardando {intervalo}s...\n")
        time.sleep(intervalo)

    def processo_envio():
        for i, linha in enumerate(conteudo, 1):
            enviar_linha(i, linha)

        campanha["usada"] = True
        with open(caminho_json, "w", encoding="utf-8") as f:
            json.dump(campanha, f, ensure_ascii=False, indent=2)

        status_por_usuario_sessao[chave]["status"] = "✅ Finalizado"
        status_por_usuario_sessao[chave]["logs"].append(
            f"✅ Envio finalizado. Sucesso: {status_por_usuario_sessao[chave]['sucesso']}, Erros: {status_por_usuario_sessao[chave]['erros']}"
        )
        execucao_por_usuario_sessao[chave] = False

    threading.Thread(target=processo_envio).start()
    return jsonify({"status": "ok", "mensagem": f"Disparo iniciado para sessão {session_id} do usuário {user_id}"})

# ----------------- ENVIO MENSAGEM ÚNICA ----------------- #
@app.route("/enviar_mensagem", methods=["POST"])
def enviar_mensagem_unica():
    data = request.get_json()
    if not data:
        return jsonify({"erro": "JSON esperado no corpo da requisição."}), 400

    session_id = data.get("sessionId")
    user_id = data.get("userId")
    numero = data.get("numero")
    mensagem = data.get("mensagem")

    if not session_id or not user_id or not numero or not mensagem:
        return jsonify({"erro": "Campos sessionId, userId, numero e mensagem são obrigatórios."}), 400

    chave = f"{user_id}_{session_id}"
    cookies = request.cookies

    if execucao_por_usuario_sessao.get(chave, False):
        return jsonify({"erro": f"Já existe um envio em andamento para a sessão {session_id} do usuário {user_id}."}), 400

    def envio_unico(session_id, user_id, numero, mensagem, cookies):
        execucao_por_usuario_sessao[chave] = True
        pausa_por_usuario_sessao[chave] = False
        status_por_usuario_sessao[chave] = {
            "logs": [],
            "sucesso": 0,
            "erros": 0,
            "progresso": 0,
            "total": 1,
            "status": "▶️ Enviando"
        }

        try:
            numero_corrigido = numero if numero.startswith("55") else "55" + numero
            payload = {
                "sessionId": session_id,
                "number": numero_corrigido,
                "message": mensagem,
                "userId": user_id
            }
            headers = {"Content-Type": "application/json"}

            status_por_usuario_sessao[chave]["logs"].append(f"📤 Enviando para {numero_corrigido}...")
            response = requests.post(API_URL, json=payload, headers=headers)

            if response.status_code in [200, 201]:
                status_por_usuario_sessao[chave]["logs"].append(f"✅ Enviado para {numero_corrigido}")
                status_por_usuario_sessao[chave]["sucesso"] = 1
                enviar_credito(user_id, cookies, quantidade=1)
            else:
                status_por_usuario_sessao[chave]["logs"].append(f"❌ Falha {numero_corrigido} | {response.status_code}")
                status_por_usuario_sessao[chave]["erros"] = 1

            status_por_usuario_sessao[chave]["progresso"] = 100
            status_por_usuario_sessao[chave]["status"] = "✅ Finalizado"

        except Exception as e:
            status_por_usuario_sessao[chave]["logs"].append(f"❌ Erro: {str(e)}")
            status_por_usuario_sessao[chave]["erros"] = 1
            status_por_usuario_sessao[chave]["status"] = "❌ Erro"
        finally:
            execucao_por_usuario_sessao[chave] = False

    threading.Thread(target=envio_unico, args=(session_id, user_id, numero, mensagem, cookies)).start()
    return jsonify({"status": "ok", "mensagem": f"Envio iniciado para {numero} na sessão {session_id}"})

# ----------------- PAUSA / CONTINUAR / PARAR ----------------- #
@app.route("/pausar", methods=["POST"])
def pausar_envio():
    data = request.get_json()
    session_id = data.get("sessionId")
    user_id = data.get("userId")
    chave = f"{user_id}_{session_id}"
    pausa_por_usuario_sessao[chave] = True
    return jsonify({"status": "ok", "mensagem": "Envio pausado."})

@app.route("/continuar", methods=["POST"])
def continuar_envio():
    data = request.get_json()
    session_id = data.get("sessionId")
    user_id = data.get("userId")
    chave = f"{user_id}_{session_id}"
    pausa_por_usuario_sessao[chave] = False
    return jsonify({"status": "ok", "mensagem": "Envio continuado."})

@app.route("/parar", methods=["POST"])
def parar_envio():
    data = request.get_json()
    session_id = data.get("sessionId")
    user_id = data.get("userId")
    chave = f"{user_id}_{session_id}"
    execucao_por_usuario_sessao[chave] = False
    return jsonify({"status": "ok", "mensagem": "Envio interrompido."})

# ----------------- RUN ----------------- #
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
