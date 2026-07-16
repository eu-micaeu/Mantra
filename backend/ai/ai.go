package ai

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"

	"Mantra/backend/chat"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// Estruturas para Ollama API
type OllamaTagResponse struct {
	Models []OllamaModel `json:"models"`
}

type OllamaModel struct {
	Name string `json:"name"`
}

type OllamaMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type OllamaOptions struct {
	Temperature float64 `json:"temperature"`
	TopP        float64 `json:"top_p"`
}

type OllamaChatRequest struct {
	Model    string          `json:"model"`
	Messages []OllamaMessage `json:"messages"`
	Stream   bool            `json:"stream"`
	Options  OllamaOptions   `json:"options"`
}

type OllamaChatResponseChunk struct {
	Message OllamaMessage `json:"message"`
	Done    bool          `json:"done"`
}

// Gerenciador de Streams para suportar cancelamento pelo frontend
type StreamManager struct {
	mu      sync.Mutex
	cancels map[string]context.CancelFunc
}

var GlobalStreamManager = &StreamManager{
	cancels: make(map[string]context.CancelFunc),
}

func (sm *StreamManager) Register(convID string, cancel context.CancelFunc) {
	sm.mu.Lock()
	defer sm.mu.Unlock()

	if oldCancel, ok := sm.cancels[convID]; ok {
		oldCancel()
	}
	sm.cancels[convID] = cancel
}

func (sm *StreamManager) Cancel(convID string) {
	sm.mu.Lock()
	defer sm.mu.Unlock()

	if cancel, ok := sm.cancels[convID]; ok {
		cancel()
		delete(sm.cancels, convID)
	}
}

func (sm *StreamManager) Remove(convID string) {
	sm.mu.Lock()
	defer sm.mu.Unlock()
	delete(sm.cancels, convID)
}

func GetAvailableModels(ollamaHost string) ([]string, error) {
	if ollamaHost == "" {
		ollamaHost = "http://localhost:11434"
	}
	ollamaHost = strings.TrimSuffix(ollamaHost, "/")

	resp, err := http.Get(fmt.Sprintf("%s/api/tags", ollamaHost))
	if err != nil {
		return nil, fmt.Errorf("não foi possível conectar ao Ollama em %s: %v", ollamaHost, err)
	}
	defer resp.Body.Close()

	var tagsResp OllamaTagResponse
	if err := json.NewDecoder(resp.Body).Decode(&tagsResp); err != nil {
		return nil, fmt.Errorf("erro ao decodificar resposta do Ollama: %v", err)
	}

	var models []string
	for _, m := range tagsResp.Models {
		models = append(models, m.Name)
	}
	return models, nil
}

func StreamPrompt(
	wailsCtx context.Context,
	convID string,
	model string,
	prompt string,
	systemPrompt string,
	temperature float64,
	topP float64,
	ollamaHost string,
) error {
	// Salva a mensagem do usuário no histórico local da conversa/playground
	_, err := chat.AddMessage(convID, "user", prompt)
	if err != nil {
		return fmt.Errorf("erro ao salvar mensagem do usuário: %v", err)
	}

	// Recupera a conversa completa do disco
	conv, err := chat.GetConversation(convID)
	if err != nil {
		return fmt.Errorf("erro ao carregar conversa: %v", err)
	}

	// Cria o contexto cancelável para a goroutine
	ctx, cancel := context.WithCancel(context.Background())
	GlobalStreamManager.Register(convID, cancel)
	defer GlobalStreamManager.Remove(convID)

	return streamOllama(wailsCtx, ctx, conv, model, systemPrompt, temperature, topP, ollamaHost)
}

func streamOllama(
	wailsCtx context.Context,
	ctx context.Context,
	conv *chat.Conversation,
	model string,
	systemPrompt string,
	temperature float64,
	topP float64,
	ollamaHost string,
) error {
	if ollamaHost == "" {
		ollamaHost = "http://localhost:11434"
	}
	ollamaHost = strings.TrimSuffix(ollamaHost, "/")

	// Prepara mensagens no formato do Ollama
	var messages []OllamaMessage
	
	// Injeta a instrução system prompt dinâmica no topo
	if systemPrompt != "" {
		messages = append(messages, OllamaMessage{
			Role:    "system",
			Content: systemPrompt,
		})
	}

	// Insere o histórico de mensagens
	for _, msg := range conv.Messages {
		role := msg.Role
		if role == "model" {
			role = "assistant"
		}
		messages = append(messages, OllamaMessage{
			Role:    role,
			Content: msg.Content,
		})
	}

	// Constrói a requisição com opções dinâmicas de calibração (Temperatura e Top-P)
	reqBody := OllamaChatRequest{
		Model:    model,
		Messages: messages,
		Stream:   true,
		Options: OllamaOptions{
			Temperature: temperature,
			TopP:        topP,
		},
	}

	jsonData, err := json.Marshal(reqBody)
	if err != nil {
		return err
	}

	url := fmt.Sprintf("%s/api/chat", ollamaHost)
	req, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewBuffer(jsonData))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("erro ao conectar no Ollama. Verifique se o Ollama está rodando em %s. Erro: %v", ollamaHost, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		bodyBytes, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("erro na API Ollama (Status %d): %s", resp.StatusCode, string(bodyBytes))
	}

	// Processa stream do Ollama linha por linha
	reader := bufio.NewReader(resp.Body)
	var fullResponseBuilder strings.Builder

	for {
		line, err := reader.ReadBytes('\n')
		if err != nil {
			if err == io.EOF {
				break
			}
			return err
		}

		var chunk OllamaChatResponseChunk
		if err := json.Unmarshal(line, &chunk); err != nil {
			continue
		}

		textChunk := chunk.Message.Content
		if textChunk != "" {
			fullResponseBuilder.WriteString(textChunk)
			
			// Emite o evento de chunk de texto para o frontend
			runtime.EventsEmit(wailsCtx, "chat:stream:"+conv.ID, map[string]interface{}{
				"chunk": textChunk,
				"done":  false,
			})
		}

		if chunk.Done {
			break
		}
	}

	// Salva a resposta completa gerada
	fullText := fullResponseBuilder.String()
	if fullText == "" {
		return fmt.Errorf("nenhum conteúdo recebido da API Ollama")
	}

	_, err = chat.AddMessage(conv.ID, "model", fullText)
	if err != nil {
		return err
	}

	// Notifica fim do stream
	runtime.EventsEmit(wailsCtx, "chat:stream:"+conv.ID, map[string]interface{}{
		"chunk": "",
		"done":  true,
	})

	return nil
}
