package chat

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"time"

	"Mantra/backend/config"
)

type Message struct {
	ID        string    `json:"id"`
	Role      string    `json:"role"` // "user" ou "model" (ou "system")
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"created_at"`
}

type Conversation struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Provider  string    `json:"provider"`
	Model     string    `json:"model"`
	CreatedAt time.Time `json:"created_at"`
	Messages  []Message `json:"messages"`
}

type ConversationSummary struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Provider  string    `json:"provider"`
	Model     string    `json:"model"`
	CreatedAt time.Time `json:"created_at"`
}

func generateID() string {
	bytes := make([]byte, 8)
	if _, err := rand.Read(bytes); err != nil {
		// Fallback para timestamp
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(bytes)
}

func GetHistoryDir() (string, error) {
	configDir, err := config.GetConfigDir()
	if err != nil {
		return "", err
	}
	dir := filepath.Join(configDir, "history")
	err = os.MkdirAll(dir, 0700)
	return dir, err
}

func GetConversations() ([]ConversationSummary, error) {
	dir, err := GetHistoryDir()
	if err != nil {
		return nil, err
	}

	files, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}

	summaries := []ConversationSummary{}
	for _, file := range files {
		if filepath.Ext(file.Name()) != ".json" {
			continue
		}

		filePath := filepath.Join(dir, file.Name())
		data, err := os.ReadFile(filePath)
		if err != nil {
			continue
		}

		var conv Conversation
		if err := json.Unmarshal(data, &conv); err != nil {
			continue
		}

		summaries = append(summaries, ConversationSummary{
			ID:        conv.ID,
			Title:     conv.Title,
			Provider:  conv.Provider,
			Model:     conv.Model,
			CreatedAt: conv.CreatedAt,
		})
	}

	// Ordena por data de criação decrescente (mais recentes primeiro)
	sort.Slice(summaries, func(i, j int) bool {
		return summaries[i].CreatedAt.After(summaries[j].CreatedAt)
	})

	return summaries, nil
}

func GetConversation(id string) (*Conversation, error) {
	dir, err := GetHistoryDir()
	if err != nil {
		return nil, err
	}

	filePath := filepath.Join(dir, fmt.Sprintf("conv_%s.json", id))
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		// Se a conversa não existir no histórico, cria uma em branco imediatamente!
		return CreateConversationById(id, "Nova IA", "ollama", "llama3")
	}

	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, err
	}

	var conv Conversation
	if err := json.Unmarshal(data, &conv); err != nil {
		return nil, err
	}

	if conv.Messages == nil {
		conv.Messages = []Message{}
	}

	return &conv, nil
}

func SaveConversation(conv *Conversation) error {
	dir, err := GetHistoryDir()
	if err != nil {
		return err
	}

	data, err := json.MarshalIndent(conv, "", "  ")
	if err != nil {
		return err
	}

	filePath := filepath.Join(dir, fmt.Sprintf("conv_%s.json", conv.ID))
	return os.WriteFile(filePath, data, 0600)
}

func CreateConversation(title string, provider string, model string) (*Conversation, error) {
	return CreateConversationById(generateID(), title, provider, model)
}

func CreateConversationById(id string, title string, provider string, model string) (*Conversation, error) {
	conv := &Conversation{
		ID:        id,
		Title:     title,
		Provider:  provider,
		Model:     model,
		CreatedAt: time.Now(),
		Messages:  []Message{},
	}

	if conv.Title == "" {
		conv.Title = "Playground Teste"
	}

	err := SaveConversation(conv)
	if err != nil {
		return nil, err
	}

	return conv, nil
}

func DeleteConversation(id string) error {
	dir, err := GetHistoryDir()
	if err != nil {
		return err
	}

	filePath := filepath.Join(dir, fmt.Sprintf("conv_%s.json", id))
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		return nil // Já não existe
	}

	return os.Remove(filePath)
}

func AddMessage(convID string, role string, content string) (*Message, error) {
	conv, err := GetConversation(convID)
	if err != nil {
		return nil, err
	}

	msg := Message{
		ID:        generateID(),
		Role:      role,
		Content:   content,
		CreatedAt: time.Now(),
	}

	conv.Messages = append(conv.Messages, msg)

	err = SaveConversation(conv)
	if err != nil {
		return nil, err
	}

	return &msg, nil
}

func ResetConversationMessages(id string) error {
	conv, err := GetConversation(id)
	if err != nil {
		return err
	}
	conv.Messages = []Message{}
	return SaveConversation(conv)
}
