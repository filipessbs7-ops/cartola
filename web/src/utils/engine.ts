import { Player, Match } from '../types';

export interface ProjectedPlayer extends Player {
  projectedPoints: number;
}

// Simple logic to evaluate match advantage
// Returns a multiplier around 1.0 (e.g., 1.2 for easy match, 0.8 for hard match)
const getMatchMultiplier = (
  clubId: number,
  matches: Match[],
  positionId: number
) => {
  const match = matches.find((m) => m.clube_casa_id === clubId || m.clube_visitante_id === clubId);
  if (!match) return 1.0;

  const isHome = match.clube_casa_id === clubId;
  let multiplier = isHome ? 1.1 : 0.95;

  // Let's assume some basic advantage: if it's home, defenders get a boost
  if (isHome && [1, 2, 3].includes(positionId)) {
    multiplier += 0.1; // Home defenders have higher chance of SG
  }

  // Attackers get a boost for home games too
  if (isHome && [4, 5].includes(positionId)) {
    multiplier += 0.05;
  }

  return multiplier;
};

export const calculateProjections = (
  players: Player[],
  matches: Match[],
  previsoes: Record<string, number> = {}
): ProjectedPlayer[] => {
  return players
    .filter((p) => p.status_id === 7) // Only probable
    .map((p) => {
      // Use media_num directly as the base prediction.
      // If a player has no games/average yet, assume a modest 2 points base.
      let basePoints = p.media_num !== 0 ? p.media_num : 2.0;

      // The match difficulty determines how well they might perform compared to their *average* form.
      // We don't add flat points for goals/assists here because `media_num` already naturally contains them.
      // This prevents players from shooting up to 20+ points unrealistically.
      const multiplier = getMatchMultiplier(p.clube_id, matches, p.posicao_id);
      
      // Let's cap the multiplier effects so projections stay grounded in reality.
      // E.g., someone with 10 avg shouldn't jump to 15 randomly without reason.
      // A previsão do modelo já considera mando e adversário; a conta simples é a reserva.
      const projected = previsoes[p.atleta_id] ?? basePoints * multiplier;

      return {
        ...p,
        // Make sure it's minimally plausible
        projectedPoints: Math.max(0, projected),
      };
    })
    .sort((a, b) => b.projectedPoints - a.projectedPoints);
};

export const FORMATIONS: Record<string, { 1: number; 2: number; 3: number; 4: number; 5: number; 6: number }> = {
  '4-3-3': { 1: 1, 2: 2, 3: 2, 4: 3, 5: 3, 6: 1 },
  '4-4-2': { 1: 1, 2: 2, 3: 2, 4: 4, 5: 2, 6: 1 },
  '3-5-2': { 1: 1, 2: 0, 3: 3, 4: 5, 5: 2, 6: 1 },
  '3-4-3': { 1: 1, 2: 0, 3: 3, 4: 4, 5: 3, 6: 1 },
  '4-5-1': { 1: 1, 2: 2, 3: 2, 4: 5, 5: 1, 6: 1 },
  '5-3-2': { 1: 1, 2: 2, 3: 3, 4: 3, 5: 2, 6: 1 },
  '5-4-1': { 1: 1, 2: 2, 3: 3, 4: 4, 5: 1, 6: 1 },
};

export const FORMATION_IDS: Record<string, number> = {
  '3-4-3': 1,
  '3-5-2': 2,
  '4-3-3': 3,
  '4-4-2': 4,
  '4-5-1': 5,
  '5-3-2': 6,
  '5-4-1': 7,
};

export interface TeamSelection {
  starters: ProjectedPlayer[];
  reserves: ProjectedPlayer[];
  captain: ProjectedPlayer | null;
}

export const buildBestTeam = (
  projectedPlayers: ProjectedPlayer[],
  formation: string,
  budget: number = 9999
): TeamSelection => {
  const requirements = FORMATIONS[formation];
  if (!requirements) return { starters: [], reserves: [], captain: null };

  const starters: ProjectedPlayer[] = [];
  const reserves: ProjectedPlayer[] = [];

  const limits = { ...requirements };
  
  // To avoid duplicates
  const addedIds = new Set<number>();

  // Pick starters
  [1, 2, 3, 4, 5, 6].forEach((pos) => {
    const required = limits[pos as keyof typeof limits];
    const availablePos = projectedPlayers.filter((p) => p.posicao_id === pos);
    
    for (let i = 0; i < required; i++) {
      if (availablePos[i]) {
        starters.push(availablePos[i]);
        addedIds.add(availablePos[i].atleta_id);
      }
    }
  });

  // Optmization will occur before picking reserves.

  // Optimize for budget if needed
  let totalCost = starters.reduce((acc, p) => acc + p.preco_num, 0);
  let iterations = 0;
  
  while (totalCost > budget && iterations < 500) {
    iterations++;
    let bestSwap = null;
    let minPointsLostPerCartoleta = Infinity;

    for (let i = 0; i < starters.length; i++) {
      const s = starters[i];
      const availableForPos = projectedPlayers.filter(
        p => p.posicao_id === s.posicao_id &&
             !addedIds.has(p.atleta_id) &&
             p.preco_num < s.preco_num
      );

      for (const a of availableForPos) {
        const savings = s.preco_num - a.preco_num;
        if (savings > 0) {
          const pointsLost = s.projectedPoints - a.projectedPoints;
          const score = pointsLost / savings; // Penalize large point loss per cartoleta saved
          if (score < minPointsLostPerCartoleta) {
            minPointsLostPerCartoleta = score;
            bestSwap = { outIndex: i, inPlayer: a, savings };
          }
        }
      }
    }

    if (bestSwap) {
      const s = starters[bestSwap.outIndex];
      addedIds.delete(s.atleta_id);
      addedIds.add(bestSwap.inPlayer.atleta_id);
      starters[bestSwap.outIndex] = bestSwap.inPlayer;
      totalCost -= bestSwap.savings;
    } else {
      break; // Cannot optimize further
    }
  }

  // Get minimum starter cost per position AFTER optimization
  const minStarterCost: Record<number, number> = {};
  starters.forEach(s => {
    if (!minStarterCost[s.posicao_id] || s.preco_num < minStarterCost[s.posicao_id]) {
      minStarterCost[s.posicao_id] = s.preco_num;
    }
  });

  // Pick reserves (1 per position if possible)
  [1, 2, 3, 4, 5].forEach((pos) => {
    // If the formation doesn't use the position (e.g. LAT in 3-5-2), no reserve
    if (limits[pos as keyof typeof limits] === 0) return;

    const maxReserveCost = minStarterCost[pos] || 999;

    const availableReserves = projectedPlayers.filter(
      (p) => p.posicao_id === pos && 
             !addedIds.has(p.atleta_id) &&
             p.preco_num <= maxReserveCost
    );
    
    if (availableReserves[0]) {
      reserves.push(availableReserves[0]);
      addedIds.add(availableReserves[0].atleta_id);
    }
  });

  // Select Captain (highest projected points among starters excluding coach)
  let captain: ProjectedPlayer | null = null;
  starters.forEach((p) => {
    if (p.posicao_id !== 6) {
      if (!captain || p.projectedPoints > captain.projectedPoints) {
        captain = p;
      }
    }
  });

  return { starters, reserves, captain };
};
