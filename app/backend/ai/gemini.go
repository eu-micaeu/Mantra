package ai

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"math/rand"
	"net/http"
	"time"

	"github.com/google/uuid"
)

// Question representa o quiz gerado pela IA
type Question struct {
	ID             string   `json:"id"`
	Pergunta       string   `json:"pergunta"`
	Alternativas   []string `json:"alternativas"`
	RespostaCorreta string   `json:"resposta_correta"` // "A", "B", "C", "D"
	Explicacao     string   `json:"explicacao"`
	Dificuldade    string   `json:"dificuldade"` // "facil", "medio", "dificil"
}

// Estruturas de dados para a API do Gemini
type GeminiPart struct {
	Text string `json:"text"`
}

type GeminiContent struct {
	Parts []GeminiPart `json:"parts"`
}

type ResponseSchema struct {
	Type       string                     `json:"type"`
	Properties map[string]*ResponseSchema `json:"properties,omitempty"`
	Items      *ResponseSchema            `json:"items,omitempty"`
	Required   []string                   `json:"required,omitempty"`
	Enum       []string                   `json:"enum,omitempty"`
}

type GenerationConfig struct {
	ResponseMimeType string          `json:"responseMimeType"`
	ResponseSchema   *ResponseSchema `json:"responseSchema,omitempty"`
}

type GeminiRequest struct {
	Contents         []GeminiContent   `json:"contents"`
	GenerationConfig *GenerationConfig `json:"generationConfig,omitempty"`
}

type GeminiResponse struct {
	Candidates []struct {
		Content struct {
			Parts []struct {
				Text string `json:"text"`
			} `json:"parts"`
		} `json:"content"`
	} `json:"candidates"`
}

// GenerateQuestion faz a requisição para a API do Gemini 2.5 Flash solicitando um JSON estruturado
func GenerateQuestion(apiKey string, xp int) (*Question, error) {
	if apiKey == "" {
		return nil, errors.New("chave da API do Gemini não configurada. Por favor, adicione-a nas configurações")
	}

	// Determina a dificuldade com base no XP do usuário
	dificuldade := "facil"
	rng := rand.New(rand.NewSource(time.Now().UnixNano()))

	if xp >= 300 {
		// Mistura fácil (20%), médio (40%) e difícil (40%)
		roll := rng.Intn(100)
		if roll < 20 {
			dificuldade = "facil"
		} else if roll < 60 {
			dificuldade = "medio"
		} else {
			dificuldade = "dificil"
		}
	} else if xp >= 100 {
		// Mistura fácil (40%) e médio (60%)
		roll := rng.Intn(100)
		if roll < 40 {
			dificuldade = "facil"
		} else {
			dificuldade = "medio"
		}
	}

	// Elabora o prompt para a IA
	prompt := fmt.Sprintf(
		"Gere uma pergunta educacional sobre Programação, Lógica de Computação, Arquitetura de Software ou Engenharia de Tecnologia. "+
			"A dificuldade deve ser obrigatoriamente: %s. "+
			"Crie 4 alternativas distintas e mutuamente exclusivas rotuladas como opções correspondentes a 'A', 'B', 'C' ou 'D'. "+
			"Defina claramente qual opção ('A', 'B', 'C' ou 'D') é a correta. "+
			"Forneça uma explicação pedagógica curta e bem embasada em português brasileiro do porquê aquela resposta é a correta.",
		dificuldade,
	)

	// Schema para obrigar o Gemini a retornar o formato exato solicitado
	schema := &ResponseSchema{
		Type: "OBJECT",
		Properties: map[string]*ResponseSchema{
			"pergunta": {Type: "STRING"},
			"alternativas": {
				Type: "ARRAY",
				Items: &ResponseSchema{Type: "STRING"},
			},
			"resposta_correta": {
				Type: "STRING",
				Enum: []string{"A", "B", "C", "D"},
			},
			"explicacao":  {Type: "STRING"},
			"dificuldade": {Type: "STRING", Enum: []string{"facil", "medio", "dificil"}},
		},
		Required: []string{"pergunta", "alternativas", "resposta_correta", "explicacao", "dificuldade"},
	}

	// Constrói a requisição
	reqBody := GeminiRequest{
		Contents: []GeminiContent{
			{
				Parts: []GeminiPart{
					{Text: prompt},
				},
			},
		},
		GenerationConfig: &GenerationConfig{
			ResponseMimeType: "application/json",
			ResponseSchema:   schema,
		},
	}

	jsonBytes, err := json.Marshal(reqBody)
	if err != nil {
		return nil, fmt.Errorf("erro ao codificar requisição da IA: %v", err)
	}

	url := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=%s", apiKey)
	req, err := http.NewRequest("POST", url, bytes.NewBuffer(jsonBytes))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("falha na conexão com a API do Gemini: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		var errData map[string]interface{}
		_ = json.NewDecoder(resp.Body).Decode(&errData)
		return nil, fmt.Errorf("API do Gemini retornou código de erro %d: %v", resp.StatusCode, errData)
	}

	var geminiResp GeminiResponse
	err = json.NewDecoder(resp.Body).Decode(&geminiResp)
	if err != nil {
		return nil, fmt.Errorf("erro ao decodificar resposta da IA: %v", err)
	}

	if len(geminiResp.Candidates) == 0 || len(geminiResp.Candidates[0].Content.Parts) == 0 {
		return nil, errors.New("a IA não retornou nenhum conteúdo válido")
	}

	// Extrai e decodifica o JSON retornado pela IA
	jsonText := geminiResp.Candidates[0].Content.Parts[0].Text
	var question Question
	err = json.Unmarshal([]byte(jsonText), &question)
	if err != nil {
		return nil, fmt.Errorf("erro ao converter resposta da IA em questão estruturada: %v. JSON retornado: %s", err, jsonText)
	}

	// Garante que o ID temporário seja gerado e anexado
	question.ID = uuid.New().String()

	// Garante consistência na dificuldade gerada
	if question.Dificuldade == "" {
		question.Dificuldade = dificuldade
	}

	// Verifica se temos exatamente 4 alternativas
	if len(question.Alternativas) != 4 {
		return nil, fmt.Errorf("a IA retornou um número incorreto de alternativas: %d", len(question.Alternativas))
	}

	return &question, nil
}
