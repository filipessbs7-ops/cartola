"""Baixa os dados públicos do Cartola e guarda em cartola.db.

Cada jogador aparece uma única vez por rodada: coletar de novo atualiza a linha,
nunca cria repetida.
"""
import sqlite3
import time
from pathlib import Path

import requests

API = "https://api.cartola.globo.com"
BANCO = Path(__file__).with_name("cartola.db")
MERCADO_ENCERRADO = 6

# Códigos que a API usa hoje
SCOUTS = ["G", "A", "FT", "FD", "FF", "FS", "PS", "DS", "SG", "DE", "DP", "V",
          "GC", "CA", "CV", "FC", "GS", "I", "PP", "PC"]

ESQUEMA = f"""
CREATE TABLE IF NOT EXISTS pontuacoes (
    jogador_id INTEGER, rodada INTEGER, clube_id INTEGER, posicao_id INTEGER,
    pontos REAL, {", ".join(f"{s} INTEGER" for s in SCOUTS)},
    PRIMARY KEY (jogador_id, rodada)
);
CREATE TABLE IF NOT EXISTS partidas (
    rodada INTEGER, casa_id INTEGER, fora_id INTEGER, gols_casa INTEGER, gols_fora INTEGER,
    PRIMARY KEY (rodada, casa_id, fora_id)
);
CREATE TABLE IF NOT EXISTS info (chave TEXT PRIMARY KEY, valor TEXT);
"""


def conectar(caminho=BANCO):
    con = sqlite3.connect(caminho)
    con.executescript(ESQUEMA)
    return con


def buscar(caminho):
    resposta = requests.get(f"{API}/{caminho}", timeout=20, headers={"User-Agent": "Mozilla/5.0"})
    resposta.raise_for_status()
    return resposta.json()


def salvar_pontuacoes(con, rodada, dados):
    linhas = [
        (int(id_), rodada, a["clube_id"], a["posicao_id"], a.get("pontuacao") or 0,
         *[(a.get("scout") or {}).get(s, 0) for s in SCOUTS])
        for id_, a in (dados.get("atletas") or {}).items()
        if a.get("entrou_em_campo") or a["posicao_id"] == 6
    ]
    con.executemany(f"INSERT OR REPLACE INTO pontuacoes VALUES ({','.join('?' * (5 + len(SCOUTS)))})", linhas)
    return len(linhas)


def salvar_partidas(con, rodada, dados):
    con.execute("DELETE FROM partidas WHERE rodada = ?", (rodada,))
    con.executemany(
        "INSERT OR REPLACE INTO partidas VALUES (?,?,?,?,?)",
        [(rodada, p["clube_casa_id"], p["clube_visitante_id"],
          p.get("placar_oficial_mandante"), p.get("placar_oficial_visitante"))
         for p in dados.get("partidas", []) if p.get("valida", True)],
    )


def atualizar(con, avisar=print):
    """Baixa só o que falta e devolve (rodada a prever, temporada encerrada?)."""
    status = buscar("mercado/status")
    atual, temporada = status["rodada_atual"], str(status["temporada"])
    encerrada = status["status_mercado"] == MERCADO_ENCERRADO

    salva = con.execute("SELECT valor FROM info WHERE chave = 'temporada'").fetchone()
    if salva and salva[0] != temporada:
        avisar(f"Temporada nova ({temporada}): começando do zero.")
        con.execute("DELETE FROM pontuacoes")
        con.execute("DELETE FROM partidas")
    con.execute("INSERT OR REPLACE INTO info VALUES ('temporada', ?)", (temporada,))

    ultima = atual if encerrada else atual - 1
    prontas = {r for (r,) in con.execute("SELECT DISTINCT rodada FROM pontuacoes")}
    for rodada in range(1, ultima + 1):
        # A última é sempre refeita, porque a Globo ainda corrige pontos depois do jogo.
        if rodada in prontas and rodada != ultima:
            continue
        n = salvar_pontuacoes(con, rodada, buscar(f"atletas/pontuados/{rodada}"))
        salvar_partidas(con, rodada, buscar(f"partidas/{rodada}"))
        con.commit()
        avisar(f"Rodada {rodada}: {n} pontuações")
        time.sleep(0.3)

    if not encerrada:
        salvar_partidas(con, atual, buscar(f"partidas/{atual}"))
    con.commit()
    return atual, encerrada
