import { useState, useEffect } from 'react';
import { fetchMercado, fetchPartidas, fetchPrevisoes } from './services/api';
import { CartolaData, CartolaMatches, Previsoes } from './types';
import { Users, BarChart2, AlertTriangle } from 'lucide-react';
import LineupGenerator from './components/LineupGenerator';
import ScoutPanel from './components/ScoutPanel';
import RiskPanel from './components/RiskPanel';
import MatchList from './components/MatchList';
import Header from './components/Header';

function App() {
  const [data, setData] = useState<CartolaData | null>(null);
  const [matches, setMatches] = useState<CartolaMatches | null>(null);
  const [previsoes, setPrevisoes] = useState<Previsoes | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'lineup' | 'scout' | 'risk'>('lineup');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [mercadoData, partidasData, previsoesData] = await Promise.all([
          fetchMercado(),
          fetchPartidas(),
          fetchPrevisoes(),
        ]);
        setData(mercadoData);
        setMatches(partidasData);
        setPrevisoes(previsoesData);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!data || !matches) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
        <p>Erro ao carregar dados do Cartola FC. Tente novamente mais tarde.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <Header />
      
      <main className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex space-x-4 mb-8">
          <button
            onClick={() => setActiveTab('lineup')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'lineup'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <Users size={20} />
            <span>Escalação Ideal</span>
          </button>
          
          <button
            onClick={() => setActiveTab('scout')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'scout'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <BarChart2 size={20} />
            <span>Top Scouts</span>
          </button>
          
          <button
            onClick={() => setActiveTab('risk')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'risk'
                ? 'bg-red-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <AlertTriangle size={20} />
            <span>Radar de Risco</span>
          </button>
        </div>

        <div className="flex flex-col xl:flex-row gap-6">
          {/* Esquerda: Anúncio 1 */}
          <div className="hidden 2xl:flex flex-col w-[160px] 2xl:w-[240px] flex-shrink-0">
            <div className="bg-gray-800 rounded-xl border border-gray-700 h-[600px] flex items-center justify-center p-4 sticky top-4">
              <div className="text-center group">
                <span className="text-gray-600 text-sm font-uppercase tracking-widest font-bold">Patrocínio</span>
                <p className="text-gray-400 mt-4 font-medium px-2 group-hover:text-orange-400 transition-colors">
                  Seu anúncio aqui:<br/><br/>
                  <a href="mailto:escalabrasil@gmail.com" className="text-orange-500 hover:underline break-all">
                    escalabrasil@<br/>gmail.com
                  </a>
                </p>
              </div>
            </div>
          </div>

          {/* Centro: Conteúdo Principal */}
          <div className="flex-1 bg-gray-800 rounded-xl shadow-xl overflow-hidden border border-gray-700 min-w-0">
            {activeTab === 'lineup' && <LineupGenerator data={data} matches={matches} previsoes={previsoes} />}
            {activeTab === 'scout' && <ScoutPanel data={data} />}
            {activeTab === 'risk' && <RiskPanel data={data} />}
          </div>

          {/* Direita: Partidas e Anúncio 2 no Celular ou Apenas Sidebar na WEB */}
          <div className="flex flex-col w-full xl:w-[300px] 2xl:w-[360px] flex-shrink-0 space-y-6">
            <MatchList matches={matches.partidas} clubes={data.clubes} rodada={matches.rodada} />
            
            <div className="bg-gray-800 rounded-xl border border-gray-700 h-[250px] flex items-center justify-center p-4">
              <div className="text-center group">
                <span className="text-gray-600 text-sm font-uppercase tracking-widest font-bold">Publicidade</span>
                <p className="text-gray-400 mt-2 font-medium px-2 group-hover:text-orange-400 transition-colors">
                  Seu anúncio aqui:<br/>
                  <a href="mailto:escalabrasil@gmail.com" className="text-orange-500 hover:underline">
                    escalabrasil@gmail.com
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
