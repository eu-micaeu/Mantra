package config

import (
	"encoding/json"
	"os"
	"path/filepath"
)

type Config struct {
	GeminiKey  string `json:"gemini_key"`
	OllamaHost string `json:"ollama_host"`
	Theme      string `json:"theme"`
	FontSize   int    `json:"font_size"`
	MongoURI   string `json:"mongo_uri"`
}

func GetConfigDir() (string, error) {
	userConfigDir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	dir := filepath.Join(userConfigDir, "Mantra")
	return dir, nil
}

func LoadConfig() (*Config, error) {
	dir, err := GetConfigDir()
	if err != nil {
		return nil, err
	}
	
	filePath := filepath.Join(dir, "config.json")
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		// Retorna configurações padrão se o arquivo não existir
		return &Config{
			GeminiKey:  "",
			OllamaHost: "http://localhost:11434",
			Theme:      "dark-obsidian",
			FontSize:   14,
			MongoURI:   "mongodb://localhost:27017",
		}, nil
	}

	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, err
	}

	var cfg Config
	err = json.Unmarshal(data, &cfg)
	if err != nil {
		return nil, err
	}

	// Garante que o host padrão do Ollama esteja definido
	if cfg.OllamaHost == "" {
		cfg.OllamaHost = "http://localhost:11434"
	}
	if cfg.Theme == "" {
		cfg.Theme = "dark-obsidian"
	}
	if cfg.FontSize == 0 {
		cfg.FontSize = 14
	}
	if cfg.MongoURI == "" {
		cfg.MongoURI = "mongodb://localhost:27017"
	}

	return &cfg, nil
}

func SaveConfig(cfg *Config) error {
	dir, err := GetConfigDir()
	if err != nil {
		return err
	}

	err = os.MkdirAll(dir, 0700)
	if err != nil {
		return err
	}

	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}

	filePath := filepath.Join(dir, "config.json")
	return os.WriteFile(filePath, data, 0600) // Somente o usuário proprietário pode ler/escrever
}
