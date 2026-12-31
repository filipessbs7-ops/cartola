# Cartola

Junta as duas versões antigas: o Python coleta e prevê, a tela em React monta o time.

![Tela do Cartola com o time sugerido, o banco de reservas e os jogos da rodada](imagens/cartola.png)

Dê dois cliques em `iniciar.bat`. Na primeira vez ele instala tudo e baixa a temporada.

- `coletor.py`: baixa as rodadas para `cartola.db`, sem repetir jogador
- `previsor.py`: treina e mede o erro em rodadas que o modelo não viu
- `atualizar.py`: roda os dois e grava `web/public/previsoes.json`
- `web/`: tela; fala com o Cartola pelo próprio PC, sem site intermediário

Testes: `venv\Scripts\python -m unittest`
