import React, { useEffect, useState } from 'react';
import { GetLeaderboard, Logout } from '../../wailsjs/go/main/App';
import { Trophy, Play, LogOut, Settings, Award, User, Sparkles, BookOpen } from 'lucide-react';

interface DashboardScreenProps {
  user: any;
  onStartQuiz: () => void;
  onGoToSettings: () => void;
  onLogout: () => void;
  onUserUpdate: (updatedUser: any) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  user,
  onStartQuiz,
  onGoToSettings,
  onLogout,
}) => {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  const currentXP = user?.xp || 0;
  const level = Math.floor(currentXP / 100) + 1;
  const xpInCurrentLevel = currentXP % 100;

  const fetchLeaderboard = async () => {
    setLoadingLeaderboard(true);
    try {
      const data = await GetLeaderboard();
      setLeaderboard(data || []);
    } catch (err) {
      console.error('Erro ao buscar ranking:', err);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [user]);

  const handleLogoutClick = async () => {
    try {
      await Logout();
      onLogout();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-black px-4 py-8 relative overflow-hidden select-none text-white flex flex-col items-center">
      <div className="w-full max-w-5xl relative z-10 flex flex-col gap-6 animate-fade-in flex-1">
        {/* Header do Dashboard */}
        <header className="flex justify-between items-center glass-panel px-6 py-4 rounded-2xl border border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center shadow-md">
              <Sparkles size={20} className="text-black" />
            </div>
            <div>
              <span className="text-xs text-neutral-400 block font-semibold uppercase tracking-wider">Bem-vindo(a),</span>
              <h2 className="text-lg font-bold text-white">{user?.username}</h2>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={onGoToSettings}
              className="text-neutral-300 hover:text-green-500 hover:bg-neutral-900 p-2.5 rounded-xl border border-transparent hover:border-neutral-800 transition-all duration-300"
              title="Configurações"
            >
              <Settings size={20} />
            </button>
            <button
              onClick={handleLogoutClick}
              className="text-neutral-300 hover:text-red-500 hover:bg-red-950/20 p-2.5 rounded-xl border border-transparent hover:border-neutral-800 transition-all duration-300"
              title="Sair"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Grid de Conteúdo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start flex-1">
          {/* Card de Perfil & Progresso */}
          <div className="md:col-span-1 flex flex-col gap-6">
            <div className="glass-panel p-6 rounded-2xl border border-neutral-800 flex flex-col items-center text-center">
              <div className="w-24 h-24 bg-neutral-900 border border-neutral-800 rounded-full flex items-center justify-center relative mb-4 ring-4 ring-green-600/20">
                <User size={48} className="text-green-500" />
                <div className="absolute -bottom-1 -right-1 bg-green-600 text-black font-black text-sm px-2.5 py-0.5 rounded-full border-2 border-black">
                  Lvl {level}
                </div>
              </div>

              <h3 className="text-xl font-bold">{user?.username}</h3>
              <p className="text-xs text-neutral-400 mt-1">{user?.email}</p>

              <div className="w-full mt-6 space-y-2 text-left">
                <div className="flex justify-between text-xs font-bold text-neutral-300">
                  <span>Progresso do Nível</span>
                  <span className="text-green-500">{xpInCurrentLevel}/100 XP</span>
                </div>
                <div className="w-full bg-neutral-900 rounded-full h-3.5 border border-neutral-850 overflow-hidden p-0.5">
                  <div
                    className="bg-green-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${xpInCurrentLevel}%` }}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 w-full mt-6 border-t border-neutral-900 pt-6">
                <div className="bg-neutral-900/50 rounded-xl p-3 border border-neutral-900">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block mb-1">XP Total</span>
                  <span className="text-lg font-black text-green-500">{currentXP}</span>
                </div>
                <div className="bg-neutral-900/50 rounded-xl p-3 border border-neutral-900">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block mb-1">Nível</span>
                  <span className="text-lg font-black text-white">{level}</span>
                </div>
              </div>
            </div>

            {/* Card Educacional / Status */}
            <div className="glass-panel p-6 rounded-2xl border border-neutral-800 text-left">
              <div className="flex items-center gap-2 mb-4 text-green-500">
                <BookOpen size={20} />
                <h4 className="font-bold text-sm tracking-wide uppercase">Dica do Quiz</h4>
              </div>
              <p className="text-neutral-300 text-xs leading-relaxed">
                As perguntas são geradas por Inteligência Artificial adaptando-se ao seu progresso de XP. 
                Ao subir de nível, você passará a responder perguntas médias e difíceis com maior valor de XP por acerto!
              </p>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between items-center text-xs bg-neutral-950 p-2 rounded-lg border border-neutral-900">
                  <span className="text-neutral-400">Fácil (0-99 XP)</span>
                  <span className="font-semibold text-green-500">+10 XP</span>
                </div>
                <div className="flex justify-between items-center text-xs bg-neutral-950 p-2 rounded-lg border border-neutral-900">
                  <span className="text-neutral-400">Médio (100-299 XP)</span>
                  <span className="font-semibold text-green-500">+20 XP</span>
                </div>
                <div className="flex justify-between items-center text-xs bg-neutral-950 p-2 rounded-lg border border-neutral-900">
                  <span className="text-neutral-400">Difícil (300+ XP)</span>
                  <span className="font-semibold text-green-500">+30 XP</span>
                </div>
              </div>
            </div>

            {/* Botão de Jogar */}
            <button
              onClick={onStartQuiz}
              className="w-full bg-green-600 hover:bg-green-500 text-black font-bold py-4 rounded-2xl shadow-xl active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-3 text-lg cursor-pointer"
            >
              <Play size={22} fill="black" className="shrink-0" />
              <span>Jogar Partida</span>
            </button>
          </div>

          {/* Ranking Competitivo */}
          <div className="md:col-span-2 glass-panel p-6 rounded-2xl border border-neutral-800 flex flex-col h-full min-h-[500px]">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <Trophy className="text-green-500 animate-bounce" size={24} />
                <h3 className="text-xl font-extrabold tracking-tight">Leaderboard Global</h3>
              </div>
              <button
                onClick={fetchLeaderboard}
                className="text-xs text-green-500 hover:text-green-400 font-bold hover:underline"
              >
                Atualizar
              </button>
            </div>

            {loadingLeaderboard ? (
              <div className="flex-1 flex flex-col items-center justify-center text-neutral-400 gap-2">
                <div className="w-8 h-8 border-2 border-green-500/30 border-t-green-500 rounded-full animate-spin"></div>
                <span className="text-xs">Carregando ranking competitivo...</span>
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-neutral-500 p-8 border-2 border-dashed border-neutral-900 rounded-2xl">
                <Award size={48} className="mb-2 opacity-30" />
                <p className="text-sm font-semibold">Nenhum jogador registrado no ranking ainda.</p>
                <p className="text-xs opacity-75 mt-1 text-center max-w-xs">Jogue a primeira partida e suba direto para o topo do leaderboard!</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {leaderboard.map((item, index) => {
                  const isCurrentUser = item.username === user?.username;
                  const rank = index + 1;
                  
                  let rankColor = 'bg-neutral-950 border-neutral-900 text-neutral-300';
                  let rankBadge = null;

                  if (rank === 1) {
                    rankColor = 'bg-neutral-950 border-green-700/40 text-green-500 font-bold';
                    rankBadge = '🥇';
                  } else if (rank === 2) {
                    rankColor = 'bg-neutral-950 border-neutral-800 text-neutral-300 font-bold';
                    rankBadge = '🥈';
                  } else if (rank === 3) {
                    rankColor = 'bg-neutral-950 border-neutral-800 text-neutral-400 font-bold';
                    rankBadge = '🥉';
                  }

                  return (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-300 ${
                        isCurrentUser
                          ? 'bg-neutral-900 border-green-600 text-white font-bold ring-1 ring-green-600/30'
                          : rankColor
                      } glass-panel-hover`}
                    >
                      <div className="flex items-center gap-4">
                        <span className="w-8 text-center text-sm font-black text-neutral-400">
                          {rankBadge || `#${rank}`}
                        </span>
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                            isCurrentUser ? 'bg-green-600 text-black' : 'bg-neutral-800 text-neutral-400'
                          }`}>
                            {item.username.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className={`font-bold ${isCurrentUser ? 'text-green-400' : 'text-neutral-200'}`}>
                              {item.username}
                            </span>
                            {isCurrentUser && (
                              <span className="ml-2 text-[9px] font-bold px-1.5 py-0.5 bg-green-600 text-black rounded-full uppercase tracking-wider">
                                Você
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="font-extrabold text-neutral-200">{item.xp}</span>
                        <span className="text-neutral-400 text-xs font-semibold">XP</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
