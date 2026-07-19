import { useState, useEffect } from 'react';
import './App.css';

interface Question {
  id: string;
  pergunta: string;
  alternativas: string[];
  resposta_correta: string;
  explicacao: string;
  dificuldade: 'facil' | 'medio' | 'dificil';
  xp: number;
}

const SAMPLE_QUESTIONS: Question[] = [
  {
    id: '1',
    pergunta: 'Qual das seguintes estruturas de dados segue a política LIFO (Last In, First Out)?',
    alternativas: [
      'Fila (Queue)',
      'Pilha (Stack)',
      'Lista Encadeada (Linked List)',
      'Árvore Binária (Binary Tree)'
    ],
    resposta_correta: 'B',
    explicacao: 'Uma pilha (Stack) empilha elementos de modo que o último elemento a entrar é o primeiro a ser removido (Last In, First Out). A fila (Queue) segue a política FIFO (First In, First Out).',
    dificuldade: 'facil',
    xp: 10
  },
  {
    id: '2',
    pergunta: 'No contexto de banco de dados MongoDB, qual é o termo equivalente a uma "tabela" em bancos de dados relacionais?',
    alternativas: [
      'Documento (Document)',
      'Campo (Field)',
      'Coleção (Collection)',
      'Índice (Index)'
    ],
    resposta_correta: 'C',
    explicacao: 'No MongoDB (banco NoSQL orientado a documentos), os registros individuais são chamados de Documentos, e estes são agrupados dentro de Coleções, as quais equivalem estruturalmente às Tabelas dos bancos SQL relacionais.',
    dificuldade: 'medio',
    xp: 20
  },
  {
    id: '3',
    pergunta: 'Qual padrão de projeto de software (Design Pattern) é ideal para garantir que uma classe tenha apenas uma única instância e forneça um ponto global de acesso a ela?',
    alternativas: [
      'Factory Method',
      'Observer',
      'Singleton',
      'Adapter'
    ],
    resposta_correta: 'C',
    explicacao: 'O padrão Singleton garante que apenas uma instância de uma classe seja instanciada durante a execução do programa e fornece um ponto de acesso global para ela, sendo comumente utilizado em conexões de banco de dados e logs.',
    dificuldade: 'dificil',
    xp: 30
  }
];

function App() {
  const [currentXP, setCurrentXP] = useState<number>(120);
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [quizXPNew, setQuizXPNew] = useState<number>(0);
  const [leaderboard, setLeaderboard] = useState([
    { name: 'Micael Rocha', xp: 480, currentUser: true },
    { name: 'Rodrigo Silva', xp: 420, currentUser: false },
    { name: 'Aline Souza', xp: 350, currentUser: false },
    { name: 'Gabriel Mendes', xp: 290, currentUser: false },
    { name: 'Sofia Lima', xp: 210, currentUser: false }
  ]);

  const activeQuestion = SAMPLE_QUESTIONS[quizIndex];

  // Atualiza leaderboard dinamicamente se o XP do usuário mudar
  useEffect(() => {
    setLeaderboard(prev => {
      const updated = prev.map(user => {
        if (user.currentUser) {
          return { ...user, xp: currentXP };
        }
        return user;
      });
      return [...updated].sort((a, b) => b.xp - a.xp);
    });
  }, [currentXP]);

  const handleOptionClick = (optionIndex: number) => {
    if (isAnswered) return;
    const optionLetter = String.fromCharCode(65 + optionIndex); // 0 -> A, 1 -> B, 2 -> C, etc.
    setSelectedAnswer(optionLetter);
  };

  const handleSubmit = () => {
    if (!selectedAnswer || isAnswered) return;

    const isCorrect = selectedAnswer === activeQuestion.resposta_correta;
    setIsAnswered(true);

    if (isCorrect) {
      setQuizXPNew(activeQuestion.xp);
      setCurrentXP(prev => prev + activeQuestion.xp);
    } else {
      setQuizXPNew(0);
    }
  };

  const handleNextQuestion = () => {
    setSelectedAnswer(null);
    setIsAnswered(false);
    setQuizXPNew(0);
    setQuizIndex(prev => (prev + 1) % SAMPLE_QUESTIONS.length);
  };

  // Cálculo da porcentagem da barra de XP no Dashboard do app mockup (teto simulado de 500 XP)
  const xpPercentage = Math.min((currentXP / 500) * 100, 100);

  return (
    <>
      {/* Navbar */}
      <header className="navbar">
        <div className="container navbar-container">
          <div className="logo" onClick={() => window.scrollTo(0, 0)}>
            <div className="logo-icon">M</div>
            Mantra
          </div>
          <nav className="nav-links">
            <a href="#features" className="nav-link">Funcionalidades</a>
            <a href="#demo" className="nav-link">Demonstração</a>
            <a href="#tecnologias" className="nav-link">Arquitetura</a>
            <a href="https://github.com/eu-micaeu/Mantra" target="_blank" rel="noopener noreferrer" className="btn btn-outline">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
              GitHub
            </a>
            <a href="https://github.com/eu-micaeu/Mantra/releases/latest/download/Mantra.exe" className="btn btn-primary" download>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '2px' }}>
                <path d="M0 3.449L9.75 2.1v9.45H0V3.449zM0 12.45h9.75v9.45L0 20.551v-8.101zM11.25 1.897L24 0v11.55H11.25V1.897zM11.25 12.45H24v11.55l-12.75-1.897v-9.653z"/>
              </svg>
              Baixar .exe
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-glow"></div>
        <div className="container">
          <div className="hero-badge">
            <span className="animate-pulse-slow">●</span> Mantra App v2.0
          </div>
          <h1 className="hero-title">
            Domine a Programação <br />
            com Inteligência Artificial
          </h1>
          <p className="hero-subtitle">
            O Mantra é um aplicativo desktop educacional que adapta o aprendizado de tecnologia ao seu nível de habilidade. Desafie-se com questionários gerados dinamicamente via Google Gemini e dispute o topo do ranking.
          </p>
          <div className="hero-actions">
            <a href="https://github.com/eu-micaeu/Mantra/releases/latest/download/Mantra.exe" className="btn btn-primary" download>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M0 3.449L9.75 2.1v9.45H0V3.449zM0 12.45h9.75v9.45L0 20.551v-8.101zM11.25 1.897L24 0v11.55H11.25V1.897zM11.25 12.45H24v11.55l-12.75-1.897v-9.653z"/>
              </svg>
              Baixar para Windows (.exe)
            </a>
            <a href="#demo" className="btn btn-secondary">
              Jogar Demonstração
            </a>
          </div>

        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="features-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">O que torna o Mantra único?</h2>
            <p className="section-subtitle">Um ecossistema robusto projetado para tornar o aprendizado de engenharia de software instigante e eficiente.</p>
          </div>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon-wrapper">🤖</div>
              <h3>Perguntas Geradas por IA</h3>
              <p>
                Utiliza a poderosa API do Google Gemini 2.5 Flash para conceber perguntas educacionais sob demanda sobre lógica, programação e arquitetura de sistemas. As questões nunca se repetem.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrapper">📈</div>
              <h3>Dificuldade Adaptativa</h3>
              <p>
                O motor do Mantra monitora sua pontuação de experiência (XP). Conforme você acerta respostas e sobe de nível, o sistema aumenta a complexidade das perguntas, estimulando seu crescimento constante.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrapper">🔒</div>
              <h3>Segurança com Go e Wails</h3>
              <p>
                Desenvolvido com backend em Go e encapsulado pelo Wails. A resposta correta e a lógica pedagógica são validadas estritamente em memória do backend, impedindo trapaças por inspeção do código frontend.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrapper">📖</div>
              <h3>Feedback Pedagógico</h3>
              <p>
                Errar faz parte do processo. Para cada pergunta submetida, a inteligência artificial retorna um feedback didático completo e conciso, explicando a fundo o motivo técnico da resposta correta.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tech Stack & Architecture */}
      <section id="tecnologias" className="tech-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Como o Ecossistema Mantra é Construído?</h2>
            <p className="section-subtitle">
              Uma arquitetura focada em desempenho e escalabilidade, dividida entre aplicação cliente e o site de apresentação.
            </p>
          </div>
          <div className="tech-grid">
            <div className="tech-box">
              <div className="tech-icon">Go</div>
              <div className="tech-name">Golang</div>
              <div className="tech-desc">Gerenciamento de rotas, API interna e segurança contra cheat.</div>
            </div>
            <div className="tech-box">
              <div className="tech-icon">W</div>
              <div className="tech-name">Wails v2</div>
              <div className="tech-desc">Empacotador nativo de aplicações desktop multiplataforma leve.</div>
            </div>
            <div className="tech-box">
              <div className="tech-icon">Re</div>
              <div className="tech-name">React + TS</div>
              <div className="tech-desc">Construção de interfaces de usuário reativas e componentizadas.</div>
            </div>
            <div className="tech-box">
              <div className="tech-icon">M</div>
              <div className="tech-name">MongoDB</div>
              <div className="tech-desc">Persistência de cadastro de estudantes e ranking global de XP.</div>
            </div>
            <div className="tech-box">
              <div className="tech-icon">♊</div>
              <div className="tech-name">Gemini API</div>
              <div className="tech-desc">Geração dinâmica inteligente de questões estruturadas.</div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="logo footer-logo">
            <div className="logo-icon">M</div>
            Mantra
          </div>
          <p className="footer-text">
            © {new Date().getFullYear()} Mantra. Desenvolvido para transformar o aprendizado de tecnologia através da IA.<br />
            Código aberto sob licença MIT.
          </p>
          <div className="footer-links">
            <a href="https://github.com/eu-micaeu/Mantra" target="_blank" rel="noopener noreferrer" className="footer-link">
              GitHub do Projeto
            </a>
            <a href="#features" className="footer-link">
              Funcionalidades
            </a>
            <a href="#demo" className="footer-link">
              Demonstração
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}

export default App;
