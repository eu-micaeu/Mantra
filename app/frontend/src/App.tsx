import { useState, useEffect } from 'react';
import { GetCurrentUser } from '../wailsjs/go/main/App';
import { AuthScreen } from './components/AuthScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { QuizScreen } from './components/QuizScreen';
import { SettingsScreen } from './components/SettingsScreen';

type Screen = 'auth' | 'dashboard' | 'quiz' | 'settings';

function App() {
  const [screen, setScreen] = useState<Screen>('auth');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [previousScreen, setPreviousScreen] = useState<Screen>('auth');

  // Verifica se há um usuário ativo logado na inicialização
  const checkSession = async () => {
    setLoading(true);
    try {
      const activeUser = await GetCurrentUser();
      if (activeUser) {
        setUser(activeUser);
        setScreen('dashboard');
      } else {
        setScreen('auth');
      }
    } catch (err) {
      console.warn('Nenhum usuário logado ou banco inacessível:', err);
      setScreen('auth');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const handleAuthSuccess = (authenticatedUser: any) => {
    setUser(authenticatedUser);
    setScreen('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    setScreen('auth');
  };

  const navigateToSettings = () => {
    setPreviousScreen(screen);
    setScreen('settings');
  };

  const handleBackFromSettings = () => {
    setScreen(previousScreen);
    // Se voltamos para o Auth ou Dashboard, tenta recarregar o usuário
    // pois a conexão com o MongoDB pode ter sido restabelecida
    checkSession();
  };

  const handleBackToDashboard = async (newXP?: number) => {
    if (newXP !== undefined && user) {
      // Atualiza o XP local para refletir imediatamente sem precisar aguardar a requisição
      setUser((prev: any) => (prev ? { ...prev, xp: newXP } : null));
    }
    
    // Atualiza o usuário chamando o backend para garantir sincronização com o banco
    try {
      const updatedUser = await GetCurrentUser();
      if (updatedUser) {
        setUser(updatedUser);
      }
    } catch (err) {
      console.error('Erro ao atualizar usuário após partida:', err);
    }
    
    setScreen('dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400 gap-3 select-none">
        <div className="w-10 h-10 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="text-xs font-bold uppercase tracking-wider animate-pulse text-purple-400">Carregando Mantra Quiz...</p>
      </div>
    );
  }

  return (
    <>
      {screen === 'auth' && (
        <AuthScreen
          onAuthSuccess={handleAuthSuccess}
          onGoToSettings={navigateToSettings}
        />
      )}
      {screen === 'dashboard' && (
        <DashboardScreen
          user={user}
          onStartQuiz={() => setScreen('quiz')}
          onGoToSettings={navigateToSettings}
          onLogout={handleLogout}
          onUserUpdate={setUser}
        />
      )}
      {screen === 'quiz' && (
        <QuizScreen
          onBackToDashboard={handleBackToDashboard}
        />
      )}
      {screen === 'settings' && (
        <SettingsScreen
          onBack={handleBackFromSettings}
        />
      )}
    </>
  );
}

export default App;
