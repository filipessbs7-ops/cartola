"""Baixa os dados, calcula as previsões e entrega para a tela (web/public/previsoes.json)."""
import json
import sys
from contextlib import closing
from datetime import datetime
from pathlib import Path

import requests

from coletor import atualizar, conectar
from previsor import carregar, prever

SAIDA = Path(__file__).with_name("web") / "public" / "previsoes.json"


def main():
    with closing(conectar()) as con:
        try:
            rodada, encerrada = atualizar(con)
        except requests.RequestException as erro:
            print(f"Não consegui falar com o Cartola: {erro}")
            return 1
        jogadores, avaliacao = prever(*carregar(con), rodada)

    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps({
        "rodada": rodada, "temporada_encerrada": encerrada,
        "gerado_em": datetime.now().isoformat(timespec="minutes"),
        "avaliacao": avaliacao, "jogadores": jogadores,
    }, ensure_ascii=False), encoding="utf-8")

    print(f"Previsões da rodada {rodada}: {len(jogadores)} jogadores")
    if avaliacao:
        print(f"Erro médio: modelo {avaliacao['erro_modelo']} x média simples {avaliacao['erro_media']} pontos")
    return 0


if __name__ == "__main__":
    sys.exit(main())
