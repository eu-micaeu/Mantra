import React, { useEffect, useState, useRef } from 'react';
import { GetNextQuestion, SubmitAnswer } from '../../wailsjs/go/main/App';
import { ArrowLeft, Clock, Sparkles, CheckCircle2, XCircle, ChevronRight, AlertCircle } from 'lucide-react';

interface QuizScreenProps {
  onBackToDashboard: (newXP?: number) => void;
}

export const QuizScreen: React.FC<QuizScreenProps> = ({ onBackToDashboard }) => {
  const [loading, setLoading] = useState(true);
  const [question, setQuestion] = useState<any>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null); // { correct, correct_answer, explicacao, xp_gained, new_xp }
  const [timeLeft, setTimeLeft] = useState(30);
  const [timerActive, setTimerActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionXP, setSessionXP] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);

  const timerRef = useRef<any>(null);

  const loadQuestion = async () => {
    setLoading(true);
    setError(null);
    setSelectedAnswer(null);
    setResult(null);
    setTimeLeft(30);

    try {
      const q = await GetNextQuestion();
      setQuestion(q);
      setTimerActive(true);
    } catch (err: any) {
      console.error(err);
      setError(err?.toString() || 'Erro ao obter questão da IA. Verifique as configurações da chave Gemini.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestion();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (timerActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && timerActive) {
      setTimerActive(false);
      handleTimeOut();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeLeft, timerActive]);

  const handleTimeOut = () => {
    handleSubmitAnswer('EXPIRADO');
  };

  const handleSelectAnswer = (option: string) => {
    if (result || submitting) return;
    setSelectedAnswer(option);
  };

  const handleSubmitClick = () => {
    if (!selectedAnswer || result || submitting) return;
    setTimerActive(false);
    handleSubmitAnswer(selectedAnswer);
  };

  const handleSubmitAnswer = async (answer: string) => {
    setSubmitting(true);
    try {
      const res = await SubmitAnswer(question.id, answer);
      setResult(res);
      setQuestionsAnswered((prev) => prev + 1);
      if (res.correct) {
        setSessionXP((prev) => prev + res.xp_gained);
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.toString() || 'Erro ao enviar resposta para validação.');
    } finally {
      setSubmitting(false);
    }
  };

  const letters = ['A', 'B', 'C', 'D'];

  const getDifficultyLabel = (diff: string) => {
    switch (diff) {
      case 'dificil': return 'Difícil 🔴';
      case 'medio': return 'Médio 🟡';
      default: return 'Fácil 🟢';
    }
  };

  return (
    <div className="min-h-screen bg-black px-4 py-8 relative overflow-hidden select-none text-white flex flex-col items-center justify-between">
      {/* Top Bar */}
      <div className="w-full max-w-3xl relative z-10 flex justify-between items-center mb-6">
        <button
          onClick={() => onBackToDashboard(result?.new_xp)}
          className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors bg-neutral-900 px-4 py-2 rounded-2xl border border-neutral-800"
        >
          <ArrowLeft size={16} />
          <span className="text-xs font-bold uppercase tracking-wider">Sair da Partida</span>
        </button>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-neutral-900 border border-green-600/40 text-green-400 px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider">
            <Sparkles size={14} />
            <span>Sessão: +{sessionXP} XP</span>
          </div>

          <div className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider border ${
            timeLeft <= 5 
              ? 'bg-red-950/20 border-red-900 text-red-400 animate-pulse' 
              : 'bg-neutral-900 border-neutral-800 text-neutral-300'
          }`}>
            <Clock size={14} />
            <span>{timeLeft}s</span>
          </div>
        </div>
      </div>

      {/* Main Area */}
      <main className="w-full max-w-3xl relative z-10 flex-1 flex flex-col justify-center items-center my-4">
        {loading ? (
          <div className="text-center p-8 flex flex-col items-center gap-3">
            <div className="w-12 h-12 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
            <p className="text-green-500 font-bold text-sm tracking-wide animate-pulse">A Inteligência Artificial está preparando sua pergunta...</p>
          </div>
        ) : error ? (
          <div className="w-full glass-panel p-8 rounded-2xl border border-red-900/40 text-center space-y-6">
            <AlertCircle size={48} className="text-red-400 mx-auto" />
            <div>
              <h3 className="text-lg font-bold text-red-200">Falha ao iniciar exercício</h3>
              <p className="text-neutral-400 text-sm mt-2 max-w-md mx-auto">{error.replace('Error:', '').trim()}</p>
            </div>
            <div className="flex justify-center gap-3">
              <button
                onClick={loadQuestion}
                className="bg-green-600 hover:bg-green-500 text-black px-6 py-3 rounded-xl font-bold text-sm transition-all duration-300"
              >
                Tentar Novamente
              </button>
              <button
                onClick={() => onBackToDashboard()}
                className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 px-6 py-3 rounded-xl font-bold text-sm transition-all duration-300"
              >
                Voltar ao Dashboard
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col gap-6 animate-scale-in">
            {/* Cabeçalho da Questão */}
            <div className="glass-panel p-6 md:p-8 rounded-2xl border border-neutral-800 text-left relative overflow-hidden">
              <div className="absolute top-0 left-0 w-2 h-full bg-green-600"></div>
              <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] uppercase font-black px-2.5 py-1 bg-neutral-950 rounded-lg border border-neutral-800 text-green-500 tracking-wider">
                  Questão #{questionsAnswered + 1}
                </span>
                <span className="text-xs font-bold text-neutral-400 bg-neutral-900/60 px-2 py-0.5 rounded border border-neutral-800">
                  {getDifficultyLabel(question.dificuldade)}
                </span>
              </div>
              <h2 className="text-lg md:text-xl font-bold leading-relaxed text-white">
                {question.pergunta}
              </h2>
            </div>

            {/* Alternativas */}
            <div className="grid grid-cols-1 gap-3.5 w-full">
              {question.alternativas.map((alt: string, index: number) => {
                const letter = letters[index];
                const isSelected = selectedAnswer === letter;
                
                let buttonStyle = 'bg-neutral-950 border-neutral-900 hover:border-green-600/50';
                let letterStyle = 'bg-neutral-900 text-neutral-455 border border-neutral-800';

                if (isSelected) {
                  buttonStyle = 'bg-green-650/10 border-green-500 ring-1 ring-green-500/20';
                  letterStyle = 'bg-green-600 text-black border-transparent';
                }

                if (result) {
                  const isCorrectAnswer = result.correct_answer === letter;
                  const isChosenAndIncorrect = isSelected && !result.correct;

                  if (isCorrectAnswer) {
                    buttonStyle = 'bg-emerald-950/20 border-emerald-500 ring-1 ring-emerald-500/20';
                    letterStyle = 'bg-emerald-500 text-black border-transparent';
                  } else if (isChosenAndIncorrect) {
                    buttonStyle = 'bg-red-950/20 border-red-500 ring-1 ring-red-500/20';
                    letterStyle = 'bg-red-500 text-white border-transparent';
                  } else {
                    buttonStyle = 'bg-neutral-950/20 border-neutral-950 opacity-40 cursor-not-allowed';
                    letterStyle = 'bg-neutral-950 text-neutral-600 border-transparent';
                  }
                }

                return (
                  <button
                    key={index}
                    disabled={!!result || submitting}
                    onClick={() => handleSelectAnswer(letter)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all duration-300 font-medium ${buttonStyle} focus:outline-none cursor-pointer`}
                  >
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 transition-colors duration-300 ${letterStyle}`}>
                      {letter}
                    </span>
                    <span className="text-neutral-200 text-sm leading-relaxed">{alt}</span>
                  </button>
                );
              })}
            </div>

            {/* Ação de confirmação antes de submeter */}
            {!result && (
              <div className="w-full flex justify-end mt-2">
                <button
                  onClick={handleSubmitClick}
                  disabled={!selectedAnswer || submitting}
                  className="bg-green-600 hover:bg-green-500 text-black font-bold py-3.5 px-8 rounded-xl active:scale-[0.98] transition-all duration-300 disabled:opacity-50 disabled:pointer-events-none text-sm shadow-md cursor-pointer"
                >
                  {submitting ? (
                    <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin"></div>
                  ) : (
                    'Confirmar Resposta'
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Rodapé Estilo Duolingo */}
      {result && (
        <div className={`w-full fixed bottom-0 left-0 right-0 py-6 px-6 border-t animate-slide-up z-50 ${
          result.correct
            ? 'bg-emerald-950/95 border-emerald-900 text-emerald-100'
            : 'bg-red-950/95 border-red-900 text-red-100'
        } backdrop-blur-md`}>
          <div className="max-w-3xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              {result.correct ? (
                <CheckCircle2 size={36} className="text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle size={36} className="text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1.5 text-left">
                <h4 className="text-lg font-black tracking-tight">
                  {result.correct ? 'Excelente! Resposta Correta' : 'Que pena! Resposta Incorreta'}
                  {result.correct && (
                    <span className="ml-2 text-xs font-bold py-0.5 px-2 bg-green-600 text-black rounded-full">
                      +{result.xp_gained} XP
                    </span>
                  )}
                </h4>
                
                {!result.correct && (
                  <p className="text-xs font-bold text-red-300 uppercase tracking-wider">
                    Gabarito: Opção {result.correct_answer}
                  </p>
                )}

                <div className="text-xs leading-relaxed opacity-90 border-t border-white/10 pt-2 font-medium max-w-2xl">
                  <span className="font-bold block mb-1">Explicação Pedagógica:</span>
                  {result.explicacao}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 shrink-0">
              <button
                onClick={() => onBackToDashboard(result.new_xp)}
                className={`px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all duration-300 cursor-pointer ${
                  result.correct
                    ? 'border-emerald-800 hover:bg-emerald-900/30'
                    : 'border-red-800 hover:bg-red-900/30'
                }`}
              >
                Voltar Menu
              </button>
              <button
                onClick={loadQuestion}
                className={`flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm shadow-md transition-all duration-300 active:scale-[0.98] cursor-pointer ${
                  result.correct
                    ? 'bg-green-600 hover:bg-green-500 text-black'
                    : 'bg-red-500 hover:bg-red-400 text-white'
                }`}
              >
                <span>Próxima</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
