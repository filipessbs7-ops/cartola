import { useState } from 'react';
import { CartolaData, Player } from '../types';
import { Target, Shield, Flame, Medal, Award } from 'lucide-react';

interface Props {
  data: CartolaData;
}

type ScoutCategory = {
  id: string;
  name: string;
  icon: React.ElementType;
  calculate: (p: Player) => number;
  format: (val: number) => string;
};

export default function ScoutPanel({ data }: Props) {
  const categories: ScoutCategory[] = [
    { id: 'ds', name: 'Desarmes (DS)', icon: Shield, calculate: p => p.scout?.DS || 0, format: v => `${v} desarmes` },
    { id: 'sg', name: 'SG (Sem Sofrer Gols)', icon: Shield, calculate: p => p.scout?.SG || 0, format: v => `${v} jogos com SG` },
    { id: 'de', name: 'Defesas (Goleiros)', icon: Shield, calculate: p => p.posicao_id === 1 ? (p.scout?.DE || 0) : 0, format: v => `${v} defesas` },
    { id: 'dp', name: 'Defesas Pênalti (DP)', icon: Award, calculate: p => p.posicao_id === 1 ? (p.scout?.DP || 0) : 0, format: v => `${v} defesas de pênalti` },
    { id: 'g', name: 'Gols (G)', icon: Target, calculate: p => p.scout?.G || 0, format: v => `${v} gols` },
    { id: 'a', name: 'Assistências (A)', icon: Award, calculate: p => p.scout?.A || 0, format: v => `${v} assistências` },
    { id: 'fin', name: 'Finalizações', icon: Flame, calculate: p => (p.scout?.FF || 0) + (p.scout?.FD || 0) + (p.scout?.FT || 0), format: v => `${v} finalizações` },
    { id: 'fs', name: 'Faltas Sofridas (FS)', icon: Medal, calculate: p => p.scout?.FS || 0, format: v => `${v} faltas sofridas` },
  ];

  const [activeCategory, setActiveCategory] = useState(categories[0].id);
  
  const currentCategory = categories.find(c => c.id === activeCategory)!;
  
  const topPlayers = data.atletas
    .filter(p => p.status_id === 7 || p.jogos_num > 0)
    .map(p => ({
      ...p,
      scoutTotal: currentCategory.calculate(p)
    }))
    .filter(p => p.scoutTotal > 0)
    .sort((a, b) => b.scoutTotal - a.scoutTotal)
    .slice(0, 10);

  return (
    <div className="p-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-2 flex items-center">
          <BarChartIcon className="mr-2 text-orange-500" /> Melhores Scouts
        </h2>
        <p className="text-gray-400">Os jogadores com os melhores números no campeonato</p>
      </div>

      <div className="flex overflow-x-auto space-x-2 pb-4 mb-6 scrollbar-hide">
        {categories.map(cat => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-full whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-orange-600 text-white font-medium'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 border border-gray-700'
              }`}
            >
              <Icon size={16} />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {topPlayers.map((player, index) => {
          const club = data.clubes[player.clube_id];
          const clubEscudo = club?.escudos?.['60x60'];
          
          return (
            <div key={player.atleta_id} className="bg-gray-800 border border-gray-700 rounded-xl p-5 relative overflow-hidden group hover:border-gray-600 transition-colors">
              <div className="absolute top-0 left-0 w-1 h-full bg-orange-500"></div>
              
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <img 
                      src={player.foto ? player.foto.replace('FORMATO', '140x140') : 'https://s2-cartola.glbimg.com/aA-HwH-zL-_0R1894u1k3wD8FDU=/140x140/smart/filters:strip_icc()/https://s2.glbimg.com/OqD0yBlyf-rR_TfM-tW7Q5Y3JtU=/https://s3.amazonaws.com/escudos.cartolafc.globo.com/default-player.png'} 
                      alt={player.apelido} 
                      className="w-14 h-14 rounded-full object-cover bg-gray-700" 
                    />
                    {clubEscudo && (
                      <img src={clubEscudo} alt={club?.nome} className="w-5 h-5 absolute -bottom-1 -right-1" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-lg leading-tight">{player.apelido}</h3>
                    <span className="text-xs font-semibold text-gray-400 bg-gray-700 px-2 py-0.5 rounded-full inline-block mt-1">
                      {data.posicoes[player.posicao_id]?.abreviacao}
                    </span>
                  </div>
                </div>
                
                <div className="text-center bg-gray-900 rounded-lg px-3 py-2 border border-gray-700 min-w-[64px]">
                  <div className="text-xs text-gray-500 font-medium">#{index + 1}</div>
                  <div className="text-xl font-black text-orange-500">{player.scoutTotal}</div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-700/50">
                <div>
                  <div className="text-xs text-gray-500 uppercase font-semibold tracking-wider mb-1">Jogos</div>
                  <div className="text-gray-300 font-medium">{player.jogos_num}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 uppercase font-semibold tracking-wider mb-1">Média / Jogo</div>
                  <div className="text-gray-300 font-medium">
                    {(player.scoutTotal / (player.jogos_num || 1)).toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {topPlayers.length === 0 && (
          <div className="col-span-full py-12 text-center text-gray-500">
            Nenhum dado encontrado para esta categoria.
          </div>
        )}
      </div>
    </div>
  );
}

// Simple internal icon for BarChart since we can't import it easily without adding to lucide again if it wasn't
function BarChartIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  );
}
