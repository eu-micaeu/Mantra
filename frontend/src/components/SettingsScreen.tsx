import React, { useEffect, useState } from 'react';
import { LoadConfig, SaveSettings } from '../../wailsjs/go/main/App';
import { ArrowLeft, Save, Database, ShieldAlert, Key, CheckCircle, AlertTriangle } from 'lucide-react';

interface SettingsScreenProps {
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const [mongoURI, setMongoURI] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchConfig = async () => {
    try {
      const cfg = await LoadConfig();
      if (cfg) {
        setMongoURI(cfg.mongo_uri || 'mongodb://localhost:27017');
        setGeminiKey(cfg.gemini_key || '');
      }
    } catch (err) {
      console.error('Falha ao carregar configurações:', err);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);

    try {
      await SaveSettings(mongoURI, geminiKey);
      setStatus({
        type: 'success',
        message: 'Configurações salvas e conexão com o MongoDB estabelecida com sucesso!',
      });
    } catch (err: any) {
      console.error(err);
      setStatus({
        type: 'error',
        message: err?.toString() || 'Configurações salvas, mas falha ao conectar ao MongoDB.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-black px-4 py-8 relative overflow-hidden select-none text-white flex flex-col items-center justify-center">
      <div className="w-full max-w-xl relative z-10 flex flex-col gap-6 animate-scale-in">
        {/* Top Bar */}
        <div className="flex items-center">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors bg-neutral-900 px-4 py-2 rounded-2xl border border-neutral-800"
          >
            <ArrowLeft size={16} />
            <span className="text-xs font-bold uppercase tracking-wider">Voltar</span>
          </button>
        </div>

        {/* Card de Configurações */}
        <div className="glass-panel p-8 rounded-2xl border border-neutral-800 space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-neutral-900 rounded-xl flex items-center justify-center border border-neutral-850 text-green-500">
              <Database size={20} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold">Configurações Gerais</h2>
              <p className="text-xs text-neutral-400">Configure as credenciais e conexões do sistema</p>
            </div>
          </div>

          {/* Feedback de Status */}
          {status && (
            <div className={`p-4 rounded-xl flex items-start gap-3 animate-slide-up text-sm border ${
              status.type === 'success'
                ? 'bg-emerald-950/20 border-emerald-900 text-emerald-300'
                : 'bg-red-950/20 border-red-900 text-red-300'
            }`}>
              {status.type === 'success' ? (
                <CheckCircle size={18} className="shrink-0 mt-0.5 text-emerald-400" />
              ) : (
                <AlertTriangle size={18} className="shrink-0 mt-0.5 text-red-400" />
              )}
              <div>
                <span className="font-semibold block mb-0.5">
                  {status.type === 'success' ? 'Sucesso' : 'Falha de Conexão'}
                </span>
                <p className="opacity-95">{status.message.replace('Error:', '').trim()}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            {/* MongoDB URI */}
            <div className="space-y-2">
              <label className="text-neutral-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Database size={14} className="text-neutral-400" />
                <span>MongoDB Connection String</span>
              </label>
              <input
                type="text"
                required
                value={mongoURI}
                onChange={(e) => setMongoURI(e.target.value)}
                placeholder="mongodb://localhost:27017"
                className="w-full bg-neutral-900/40 border border-neutral-900 focus:border-green-500 focus:ring-1 focus:ring-green-500/30 rounded-xl py-3 px-4 text-neutral-200 placeholder-neutral-700 outline-none transition-all duration-300 text-sm font-medium"
              />
              <span className="text-[10px] text-neutral-500 block leading-normal">
                Insira a URL do MongoDB local ou string de conexão do MongoDB Atlas (ex: mongodb+srv://...)
              </span>
            </div>

            {/* Gemini API Key */}
            <div className="space-y-2">
              <label className="text-neutral-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Key size={14} className="text-neutral-400" />
                <span>Gemini API Key</span>
              </label>
              <input
                type="password"
                required
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Cole sua chave da API do Gemini aqui"
                className="w-full bg-neutral-900/40 border border-neutral-900 focus:border-green-500 focus:ring-1 focus:ring-green-500/30 rounded-xl py-3 px-4 text-neutral-200 placeholder-neutral-700 outline-none transition-all duration-300 text-sm font-medium"
              />
              <span className="text-[10px] text-neutral-500 block leading-normal flex items-center gap-1">
                <ShieldAlert size={12} className="shrink-0" />
                <span>Necessária para a geração automática de perguntas via IA. A chave é guardada localmente.</span>
              </span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-green-600 hover:bg-green-500 text-black font-bold py-3.5 rounded-xl shadow-lg active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:pointer-events-none mt-6 cursor-pointer"
            >
              {saving ? (
                <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin"></div>
              ) : (
                <>
                  <Save size={16} />
                  <span>Salvar Preferências</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
