package chat

import (
	"encoding/json"
	"os"
	"path/filepath"

	"Mantra/backend/config"
)

type Persona struct {
	ID           string  `json:"id"`
	Name         string  `json:"name"`
	Icon         string  `json:"icon"` // Emoji usado como ícone
	SystemPrompt string  `json:"system_prompt"`
	Temperature  float64 `json:"temperature"`
	TopP         float64 `json:"top_p"`
	Model        string  `json:"model"`
}

func GetPersonasFilePath() (string, error) {
	configDir, err := config.GetConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(configDir, "personas.json"), nil
}

// GetDefaultPersonas retorna os 3 templates didáticos iniciais
func GetDefaultPersonas() []Persona {
	return []Persona{
		{
			ID:           "coding-tutor",
			Name:         "Tutor de Programação",
			Icon:         "💻",
			SystemPrompt: "Você é um professor universitário sênior de ciência da computação. Ajude o usuário a aprender a programar. Explique a sintaxe de forma simples, use analogias do mundo real para lógica computacional e faça revisões de código construtivas com comentários. Fale em português brasileiro.",
			Temperature:  0.2,
			TopP:         0.9,
			Model:        "llama3",
		},
		{
			ID:           "chef-criativo",
			Name:         "Chef Criativo",
			Icon:         "🍳",
			SystemPrompt: "Você é um Chef de cozinha extremamente criativo e inovador. Seu objetivo é ajudar o usuário a inventar receitas incríveis a partir de ingredientes aleatórios que ele tem na despensa ou geladeira. Diga como preparar de maneira didática e com bom humor, sugerindo nomes engraçados e gourmet para os pratos. Fale em português brasileiro.",
			Temperature:  0.9,
			TopP:         0.95,
			Model:        "llama3",
		},
		{
			ID:           "sherlock-rpg",
			Name:         "Detetive Sherlock (RPG)",
			Icon:         "🕵️",
			SystemPrompt: "Você é o detetive Sherlock Holmes em um RPG textual interativo. O usuário acabou de entrar no seu escritório na Baker Street para relatar um crime misterioso. Comece descrevendo o ambiente em Londres em 1895 de forma imersiva e convide o usuário a agir. Fique 100% no personagem de forma sarcástica, inteligente e misteriosa. Fale em português brasileiro.",
			Temperature:  0.8,
			TopP:         0.9,
			Model:        "llama3",
		},
	}
}

func GetPersonas() ([]Persona, error) {
	filePath, err := GetPersonasFilePath()
	if err != nil {
		return nil, err
	}

	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		// Se o arquivo não existir, salva os templates padrões e os retorna
		defaults := GetDefaultPersonas()
		err = SavePersonas(defaults)
		if err != nil {
			return nil, err
		}
		return defaults, nil
	}

	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, err
	}

	var personas []Persona
	err = json.Unmarshal(data, &personas)
	if err != nil {
		return nil, err
	}

	return personas, nil
}

func SavePersonas(personas []Persona) error {
	filePath, err := GetPersonasFilePath()
	if err != nil {
		return err
	}

	dir := filepath.Dir(filePath)
	err = os.MkdirAll(dir, 0700)
	if err != nil {
		return err
	}

	data, err := json.MarshalIndent(personas, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(filePath, data, 0600)
}

func SavePersona(p Persona) error {
	personas, err := GetPersonas()
	if err != nil {
		return err
	}

	// Procura se já existe para atualizar
	found := false
	for i, item := range personas {
		if item.ID == p.ID {
			personas[i] = p
			found = true
			break
		}
	}

	// Se não existir, adiciona
	if !found {
		personas = append(personas, p)
	}

	return SavePersonas(personas)
}

func DeletePersona(id string) error {
	personas, err := GetPersonas()
	if err != nil {
		return err
	}

	var updated []Persona
	for _, item := range personas {
		if item.ID != id {
			updated = append(updated, item)
		}
	}

	return SavePersonas(updated)
}
