export interface Scout {
  G?: number; // Gol
  A?: number; // Assistência
  FT?: number; // Finalização na trave
  FD?: number; // Finalização defendida
  FF?: number; // Finalização para fora
  FS?: number; // Falta sofrida
  PS?: number; // Pênalti sofrido
  DP?: number; // Defesa de pênalti
  SG?: number; // Jogo sem sofrer gol
  DE?: number; // Defesa
  DS?: number; // Desarme
  PP?: number; // Pênalti perdido
  FC?: number; // Falta cometida
  CR?: number; // Cartão vermelho
  CA?: number; // Cartão amarelo
  GS?: number; // Gol sofrido
  GC?: number; // Gol contra
  CV?: number; // Cartão vermelho
  PC?: number; // Pênalti cometido
  I?: number; // Impedimento
  V?: number; // Vitória
}

export interface Player {
  atleta_id: number;
  apelido: string;
  foto: string;
  pontos_num: number;
  preco_num: number;
  variacao_num: number;
  media_num: number;
  jogos_num: number;
  clube_id: number;
  posicao_id: number;
  status_id: number;
  scout: Scout;
}

export interface Club {
  id: number;
  nome: string;
  abreviacao: string;
  escudos: {
    '60x60': string;
    '45x45': string;
    '30x30': string;
  };
}

export interface Position {
  id: number;
  nome: string;
  abreviacao: string;
}

export interface Match {
  clube_casa_id: number;
  clube_visitante_id: number;
  partida_data: string;
  local: string;
  valida: boolean;
}

export interface CartolaData {
  atletas: Player[];
  clubes: Record<string, Club>;
  posicoes: Record<string, Position>;
}

export interface CartolaMatches {
  partidas: Match[];
  rodada: number;
}

export interface Previsoes {
  rodada: number;
  temporada_encerrada: boolean;
  gerado_em: string;
  avaliacao: { erro_modelo: number; erro_media: number; rodadas_testadas: number } | null;
  jogadores: Record<string, number>;
}
