package main

import (
	"context"
	"errors"
	"fmt"
	"sync"

	"Mantra/backend/ai"
	"Mantra/backend/config"
	"Mantra/backend/db"
)

// App struct contendo contexto Wails, usuário autenticado e perguntas ativas para validação contra trapaças
type App struct {
	ctx             context.Context
	currentUser     *db.User
	activeQuestions sync.Map // guarda questionID -> *ai.Question
}

// NewApp cria uma nova instância do App
func NewApp() *App {
	return &App{}
}

// startup é chamado quando o Wails inicializa
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx

	// Tenta conectar ao MongoDB na inicialização usando as configurações salvas
	cfg, err := config.LoadConfig()
	if err == nil && cfg.MongoURI != "" {
		// Executa a conexão em background para não travar a abertura da janela do app
		go func() {
			err := db.Connect(cfg.MongoURI)
			if err != nil {
				fmt.Printf("[Startup] Falha ao conectar no MongoDB: %v\n", err)
			} else {
				fmt.Println("[Startup] Conectado ao MongoDB com sucesso!")
			}
		}()
	}
}

// LoadConfig expõe a leitura de configurações para o frontend
func (a *App) LoadConfig() (*config.Config, error) {
	return config.LoadConfig()
}

// SaveSettings salva as configurações de banco e de IA, e tenta reconectar ao banco
func (a *App) SaveSettings(mongoURI string, geminiKey string) error {
	cfg, err := config.LoadConfig()
	if err != nil {
		cfg = &config.Config{}
	}

	cfg.MongoURI = mongoURI
	cfg.GeminiKey = geminiKey

	err = config.SaveConfig(cfg)
	if err != nil {
		return fmt.Errorf("falha ao salvar arquivo de configurações: %v", err)
	}

	// Tenta conectar ao MongoDB com a nova URI
	err = db.Connect(mongoURI)
	if err != nil {
		return fmt.Errorf("configurações salvas, mas falhou ao conectar ao MongoDB: %v", err)
	}

	return nil
}

// Register registra um novo usuário e o loga automaticamente
func (a *App) Register(username, email, password string) (*db.User, error) {
	user, err := db.RegisterUser(username, email, password)
	if err != nil {
		return nil, err
	}

	a.currentUser = user
	return user, nil
}

// Login valida as credenciais do usuário e inicia a sessão ativa
func (a *App) Login(usernameOrEmail, password string) (*db.User, error) {
	user, err := db.AuthenticateUser(usernameOrEmail, password)
	if err != nil {
		return nil, err
	}

	a.currentUser = user
	return user, nil
}

// Logout limpa a sessão local do usuário
func (a *App) Logout() error {
	a.currentUser = nil
	return nil
}

// GetCurrentUser retorna o usuário autenticado na sessão corrente
func (a *App) GetCurrentUser() (*db.User, error) {
	if a.currentUser == nil {
		return nil, errors.New("nenhum usuário autenticado")
	}

	// Recarrega os dados do banco para garantir que o XP/status esteja atualizado
	user, err := db.GetUser(a.currentUser.ID.Hex())
	if err != nil {
		// Se o usuário foi deletado ou houve falha, retorna o objeto local como fallback
		return a.currentUser, nil
	}

	a.currentUser = user
	return user, nil
}

// GetLeaderboard retorna o ranking competitivo de XP (top 20)
func (a *App) GetLeaderboard() ([]db.UserSummary, error) {
	return db.GetLeaderboard(20)
}

// GetNextQuestion gera uma questão via Gemini com base no XP do usuário e guarda os dados sensíveis em memória
func (a *App) GetNextQuestion() (map[string]interface{}, error) {
	if a.currentUser == nil {
		return nil, errors.New("você precisa estar logado para gerar perguntas")
	}

	cfg, err := config.LoadConfig()
	if err != nil || cfg.GeminiKey == "" {
		return nil, errors.New("chave da API do Gemini não configurada nas preferências")
	}

	// Garante que o banco está conectado caso a conexão da inicialização tenha falhado
	if db.MongoClient == nil {
		err = db.Connect(cfg.MongoURI)
		if err != nil {
			return nil, fmt.Errorf("banco de dados offline: %v. Verifique a URI nas configurações", err)
		}
	}

	// Recarrega o usuário atual para obter o XP mais atualizado
	user, err := db.GetUser(a.currentUser.ID.Hex())
	xp := 0
	if err == nil {
		a.currentUser = user
		xp = user.XP
	} else {
		xp = a.currentUser.XP
	}

	// Gera a questão via Gemini API
	question, err := ai.GenerateQuestion(cfg.GeminiKey, xp)
	if err != nil {
		return nil, err
	}

	// Salva na memória em cache para validação de respostas no backend
	a.activeQuestions.Store(question.ID, question)

	// Retorna a pergunta sem resposta_correta e explicação para evitar cheating (trapaças) no front
	response := map[string]interface{}{
		"id":           question.ID,
		"pergunta":     question.Pergunta,
		"alternativas": question.Alternativas,
		"dificuldade":  question.Dificuldade,
	}

	return response, nil
}

// SubmitAnswer valida a resposta enviada pelo usuário, atualiza o XP no banco e retorna o feedback pedagógico
func (a *App) SubmitAnswer(questionID string, answer string) (map[string]interface{}, error) {
	if a.currentUser == nil {
		return nil, errors.New("usuário não autenticado")
	}

	// Tenta recuperar a pergunta guardada na memória
	val, ok := a.activeQuestions.Load(questionID)
	if !ok {
		return nil, errors.New("pergunta inválida ou tempo expirado")
	}
	question := val.(*ai.Question)

	// Remove imediatamente de memória para evitar que o usuário tente enviar múltiplas respostas para o mesmo ID
	a.activeQuestions.Delete(questionID)

	correct := question.RespostaCorreta == answer
	xpGained := 0
	newXP := a.currentUser.XP

	if correct {
		// Define o XP ganho de acordo com a dificuldade da pergunta
		switch question.Dificuldade {
		case "medio":
			xpGained = 20
		case "dificil":
			xpGained = 30
		default: // "facil"
			xpGained = 10
		}

		// Atualiza o banco de dados MongoDB
		updatedXP, err := db.UpdateXP(a.currentUser.ID.Hex(), xpGained)
		if err != nil {
			fmt.Printf("Falha ao atualizar XP no banco: %v\n", err)
		} else {
			newXP = updatedXP
			a.currentUser.XP = updatedXP
		}
	}

	result := map[string]interface{}{
		"correct":         correct,
		"correct_answer":  question.RespostaCorreta,
		"explicacao":      question.Explicacao,
		"xp_gained":       xpGained,
		"new_xp":          newXP,
	}

	return result, nil
}
