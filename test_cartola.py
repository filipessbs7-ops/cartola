import unittest

import pandas as pd

from coletor import SCOUTS, conectar, salvar_partidas, salvar_pontuacoes
from previsor import carregar, montar


def atleta(pontos, clube=1, posicao=5, **scout):
    return {"clube_id": clube, "posicao_id": posicao, "pontuacao": pontos, "scout": scout, "entrou_em_campo": True}


class Cartola(unittest.TestCase):
    def setUp(self):
        self.con = conectar(":memory:")
        self.addCleanup(self.con.close)

    def test_coletar_duas_vezes_nao_repete(self):
        salvar_pontuacoes(self.con, 1, {"atletas": {"10": atleta(3)}})
        salvar_pontuacoes(self.con, 1, {"atletas": {"10": atleta(5, G=1)}})
        self.assertEqual(self.con.execute("SELECT pontos, G FROM pontuacoes").fetchall(), [(5.0, 1)])

    def test_quem_nao_jogou_fica_fora(self):
        reserva = {**atleta(0), "entrou_em_campo": False}
        tecnico = {**atleta(4, posicao=6), "entrou_em_campo": False}
        self.assertEqual(salvar_pontuacoes(self.con, 1, {"atletas": {"1": reserva, "2": tecnico}}), 1)

    def test_nao_usa_o_futuro(self):
        for r in range(1, 7):
            salvar_pontuacoes(self.con, r, {"atletas": {"10": atleta(100 if r >= 5 else 2)}})
            salvar_partidas(self.con, r, {"partidas": [{"clube_casa_id": 1, "clube_visitante_id": 2}]})
        x = montar(*carregar(self.con), 5).iloc[0]
        self.assertEqual((x.media, x.jogos, x.em_casa), (2, 4, 1))

    def test_scouts_da_api_atual(self):
        self.assertTrue({"DE", "DS", "GS", "PS", "PC", "V"} <= set(SCOUTS))
        self.assertIsInstance(carregar(self.con)[0], pd.DataFrame)


if __name__ == "__main__":
    unittest.main()
