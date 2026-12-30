import { CartolaData, CartolaMatches, Previsoes } from '../types';

// O próprio servidor local repassa ao Cartola (ver vite.config.ts); nada passa por terceiros.
const API = '/cartola-api';

export const fetchMercado = async (): Promise<CartolaData> => {
  try {
    const res = await fetch(`${API}/atletas/mercado`);
    if (!res.ok) throw new Error('Failed to fetch mercado');
    return res.json();
  } catch (error) {
    console.error(error);
    throw error;
  }
};

export const fetchPartidas = async (): Promise<CartolaMatches> => {
  try {
    const res = await fetch(`${API}/partidas`);
    if (!res.ok) throw new Error('Failed to fetch partidas');
    return res.json();
  } catch (error) {
    console.error(error);
    throw error;
  }
};

export const authenticateGlobo = async (email: string, password: string): Promise<string> => {
  try {
    const res = await fetch(`/api/auth/globo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      throw new Error(data.error || 'Autenticação falhou.');
    }

    if (data.glbId) {
      return data.glbId; // Cartola accepts glbId
    }

    throw new Error('Não foi possível obter o token de acesso (GLBID).');
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

export const submitLineup = async (token: string, payload: any): Promise<any> => {
  try {
    const res = await fetch(`${API}/auth/mercado/esquadrao`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GLB-Token': token
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errText = await res.text();
      let msg = 'Failed to apply lineup';
      try {
        msg = JSON.parse(errText).mensagem || msg;
      } catch {
        // Fallback to generic message
      }
      throw new Error(msg);
    }

    return res.json();
  } catch (error) {
    console.error('Error submitting lineup:', error);
    throw error;
  }
};


// Geradas por atualizar.py. Sem o arquivo, a tela usa a média do jogador.
export const fetchPrevisoes = async (): Promise<Previsoes | null> => {
  try {
    const res = await fetch('/previsoes.json', { cache: 'no-store' });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
};
