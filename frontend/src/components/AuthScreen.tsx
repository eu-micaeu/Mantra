import React, { useState } from 'react';
import { Register, Login } from '../../wailsjs/go/main/App';
import { GraduationCap, LogIn, UserPlus, Key, Mail, User, Settings, AlertTriangle } from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: (user: any) => void;
  onGoToSettings: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess, onGoToSettings }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const user = await Login(username, password);
        onAuthSuccess(user);
      } else {
        if (!email.includes('@')) {
          throw new Error('Por favor, insira um e-mail válido.');
        }
        const user = await Register(username, email, password);
        onAuthSuccess(user);
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.toString() || 'Ocorreu um erro inesperado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black px-4 relative overflow-hidden select-none">
      <div className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-2xl relative z-10 border border-neutral-800 animate-scale-in">
        {/* Botão de configurações flutuante */}
        <button
          onClick={onGoToSettings}
          className="absolute top-6 right-6 text-neutral-400 hover:text-green-500 transition-colors p-2 hover:bg-neutral-900 rounded-xl"
          title="Configurações de Conexão e API"
        >
          <Settings size={20} />
        </button>

        {/* Logo / Título */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-green-600 rounded-2xl flex items-center justify-center mb-4 ring-2 ring-green-500/20">
            <GraduationCap className="text-black" size={32} />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            MANTRA <span className="text-green-500">QUIZ</span>
          </h1>
          <p className="text-neutral-400 text-sm mt-1 text-center font-medium">
            {isLogin ? 'Desafie sua mente e suba no ranking competitivo' : 'Crie sua conta para começar a competir'}
          </p>
        </div>

        {/* Mensagens de Erro */}
        {error && (
          <div className="mb-6 p-4 bg-red-950/20 border border-red-900/50 text-red-300 rounded-xl flex items-start gap-3 animate-slide-up text-sm">
            <AlertTriangle size={18} className="shrink-0 mt-0.5 text-red-400" />
            <div>
              <span className="font-semibold block mb-0.5">Erro na Autenticação</span>
              <p className="opacity-90 font-medium">{error.replace('Error:', '').trim()}</p>
            </div>
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-neutral-300 text-xs font-semibold uppercase tracking-wider mb-2">
              {isLogin ? 'Usuário ou E-mail' : 'Nome de Usuário'}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-500">
                <User size={18} />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isLogin ? 'ex: micael ou email@ex.com' : 'Escolha um apelido único'}
                className="w-full bg-neutral-900/40 border border-neutral-800 focus:border-green-500 focus:ring-1 focus:ring-green-500/30 rounded-xl py-3 pl-11 pr-4 text-neutral-200 placeholder-neutral-600 outline-none transition-all duration-300"
              />
            </div>
          </div>

          {!isLogin && (
            <div>
              <label className="block text-neutral-300 text-xs font-semibold uppercase tracking-wider mb-2">
                E-mail
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-500">
                  <Mail size={18} />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full bg-neutral-900/40 border border-neutral-800 focus:border-green-500 focus:ring-1 focus:ring-green-500/30 rounded-xl py-3 pl-11 pr-4 text-neutral-200 placeholder-neutral-600 outline-none transition-all duration-300"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-neutral-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Senha
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-500">
                <Key size={18} />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-neutral-900/40 border border-neutral-800 focus:border-green-500 focus:ring-1 focus:ring-green-500/30 rounded-xl py-3 pl-11 pr-4 text-neutral-200 placeholder-neutral-600 outline-none transition-all duration-300"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 bg-green-600 hover:bg-green-500 active:scale-[0.98] text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all duration-300 disabled:opacity-50 disabled:pointer-events-none"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin"></div>
            ) : (
              <>
                {isLogin ? <LogIn size={18} /> : <UserPlus size={18} />}
                {isLogin ? 'Entrar no Quiz' : 'Criar minha Conta'}
              </>
            )}
          </button>
        </form>

        {/* Alternância de Modo */}
        <div className="mt-8 text-center border-t border-neutral-900 pt-6">
          <p className="text-neutral-400 text-sm font-medium">
            {isLogin ? 'Não tem uma conta?' : 'Já possui uma conta?'}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
              }}
              className="text-green-500 hover:text-green-400 font-bold ml-1.5 transition-colors focus:outline-none"
            >
              {isLogin ? 'Cadastre-se' : 'Faça Login'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
