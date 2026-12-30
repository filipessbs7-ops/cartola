"""Prevê os pontos de cada jogador usando só o que se sabia antes da rodada."""
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor

MIN_JOGOS = 3
PRIMEIRA_RODADA = 5  # antes disso há pouco histórico
RODADAS_TESTE = 5
COLUNAS = ["posicao_id", "media", "media_3", "media_5", "desvio", "jogos", "gols", "assistencias",
           "finalizacoes", "desarmes", "sem_sofrer_gol", "em_casa", "clube_media", "adversario_cede"]


def carregar(con):
    return (pd.read_sql("SELECT * FROM pontuacoes", con),
            pd.read_sql("SELECT * FROM partidas", con))


def _confrontos(partidas):
    """Uma linha por clube em cada rodada: adversário e mando de campo."""
    casa = partidas.rename(columns={"casa_id": "clube_id", "fora_id": "adversario_id"}).assign(em_casa=1)
    fora = partidas.rename(columns={"fora_id": "clube_id", "casa_id": "adversario_id"}).assign(em_casa=0)
    juntos = pd.concat([casa, fora])[["rodada", "clube_id", "adversario_id", "em_casa"]]
    return juntos.drop_duplicates(["rodada", "clube_id"])


def montar(pontuacoes, partidas, rodada):
    """Características de cada jogador, olhando apenas rodadas anteriores a `rodada`."""
    antes = pontuacoes[pontuacoes.rodada < rodada].sort_values("rodada")
    if antes.empty:
        return pd.DataFrame(columns=["jogador_id", *COLUNAS])
    g = antes.groupby("jogador_id")
    x = pd.DataFrame({
        "posicao_id": g.posicao_id.last(),
        "clube_id": g.clube_id.last(),
        "media": g.pontos.mean(),
        "media_3": g.pontos.apply(lambda s: s.tail(3).mean()),
        "media_5": g.pontos.apply(lambda s: s.tail(5).mean()),
        "desvio": g.pontos.std().fillna(0),
        "jogos": g.size(),
        "gols": g.G.mean(),
        "assistencias": g.A.mean(),
        "finalizacoes": (antes.FD + antes.FF + antes.FT).groupby(antes.jogador_id).mean(),
        "desarmes": g.DS.mean(),
        "sem_sofrer_gol": g.SG.mean(),
    })
    x = x[x.jogos >= MIN_JOGOS].reset_index()

    confrontos = _confrontos(partidas)
    x = x.merge(confrontos[confrontos.rodada == rodada].drop(columns="rodada"), on="clube_id", how="left")
    x["em_casa"] = x.em_casa.fillna(0.5)
    x["clube_media"] = x.clube_id.map(antes.groupby("clube_id").pontos.mean())

    # Quantos pontos o adversário costuma ceder para quem joga nessa posição
    cede = (antes.merge(confrontos, on=["rodada", "clube_id"])
            .groupby(["adversario_id", "posicao_id"]).pontos.mean().rename("adversario_cede").reset_index())
    x = x.merge(cede, on=["adversario_id", "posicao_id"], how="left")
    x["adversario_cede"] = x.adversario_cede.fillna(x.posicao_id.map(antes.groupby("posicao_id").pontos.mean()))
    return x


def _exemplos(pontuacoes, partidas, rodadas):
    blocos = []
    for r in rodadas:
        real = pontuacoes.loc[pontuacoes.rodada == r, ["jogador_id", "pontos"]]
        blocos.append(montar(pontuacoes, partidas, r).merge(real, on="jogador_id").assign(rodada=r))
    return pd.concat(blocos, ignore_index=True)


def _treinar(d):
    return GradientBoostingRegressor(n_estimators=150, learning_rate=0.04, max_depth=3, subsample=0.7,
                                     min_samples_leaf=30, random_state=42).fit(d[COLUNAS], d.pontos)


def prever(pontuacoes, partidas, rodada):
    """Devolve ({jogador_id: pontos}, avaliação). Vazio se ainda não há histórico."""
    fechadas = [r for r in sorted(pontuacoes.rodada.unique()) if PRIMEIRA_RODADA <= r < rodada]
    if len(fechadas) <= RODADAS_TESTE:
        return {}, None
    d = _exemplos(pontuacoes, partidas, fechadas)

    # Avalia em rodadas que o modelo não viu, comparando com "usar a média do jogador"
    corte = fechadas[-RODADAS_TESTE]
    treino, teste = d[d.rodada < corte], d[d.rodada >= corte]
    erro = lambda p: float(np.abs(teste.pontos - p).mean())
    avaliacao = {"erro_modelo": round(erro(_treinar(treino).predict(teste[COLUNAS])), 2),
                 "erro_media": round(erro(teste.media), 2),
                 "rodadas_testadas": RODADAS_TESTE, "exemplos": len(teste)}

    x = montar(pontuacoes, partidas, rodada)
    pontos = _treinar(d).predict(x[COLUNAS])
    return {int(j): round(float(p), 2) for j, p in zip(x.jogador_id, pontos)}, avaliacao
