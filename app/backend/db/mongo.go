package db

import (
	"context"
	"errors"
	"fmt"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"golang.org/x/crypto/bcrypt"
)

// User representa o usuário no banco de dados
type User struct {
	ID           primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Username     string             `bson:"username" json:"username"`
	Email        string             `bson:"email" json:"email"`
	PasswordHash string             `bson:"password_hash" json:"-"`
	XP           int                `bson:"xp" json:"xp"`
	CreatedAt    time.Time          `bson:"created_at" json:"created_at"`
}

// UserSummary representa as informações simplificadas do usuário para o ranking
type UserSummary struct {
	Username string `bson:"username" json:"username"`
	XP       int    `bson:"xp" json:"xp"`
}

var (
	MongoClient *mongo.Client
	UserCol     *mongo.Collection
)

// Connect conecta ao banco de dados MongoDB
func Connect(uri string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	clientOptions := options.Client().ApplyURI(uri)
	client, err := mongo.Connect(ctx, clientOptions)
	if err != nil {
		return fmt.Errorf("falha ao conectar ao MongoDB: %v", err)
	}

	// Verifica se a conexão está ativa
	err = client.Ping(ctx, nil)
	if err != nil {
		return fmt.Errorf("não foi possível pingar o MongoDB: %v", err)
	}

	MongoClient = client
	UserCol = client.Database("mantra_quiz").Collection("users")

	// Criar índices únicos para Username e Email
	_, _ = UserCol.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{Key: "username", Value: 1}},
		Options: options.Index().SetUnique(true),
	})

	_, _ = UserCol.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{Key: "email", Value: 1}},
		Options: options.Index().SetUnique(true),
	})

	return nil
}

// RegisterUser registra um novo usuário criptografando a senha com bcrypt
func RegisterUser(username, email, password string) (*User, error) {
	if MongoClient == nil || UserCol == nil {
		return nil, errors.New("banco de dados não está conectado")
	}

	if username == "" || email == "" || password == "" {
		return nil, errors.New("todos os campos são obrigatórios")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	// Verifica se o usuário ou e-mail já existe
	var existingUser User
	err := UserCol.FindOne(ctx, bson.M{
		"$or": []bson.M{
			{"username": username},
			{"email": email},
		},
	}).Decode(&existingUser)

	if err == nil {
		if existingUser.Username == username {
			return nil, errors.New("este nome de usuário já está em uso")
		}
		return nil, errors.New("este endereço de e-mail já está em uso")
	}

	// Criptografa a senha
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), 12)
	if err != nil {
		return nil, fmt.Errorf("erro ao processar senha: %v", err)
	}

	newUser := User{
		ID:           primitive.NewObjectID(),
		Username:     username,
		Email:        email,
		PasswordHash: string(hashedPassword),
		XP:           0,
		CreatedAt:    time.Now(),
	}

	_, err = UserCol.InsertOne(ctx, newUser)
	if err != nil {
		return nil, fmt.Errorf("erro ao inserir usuário: %v", err)
	}

	return &newUser, nil
}

// AuthenticateUser valida as credenciais contra o MongoDB e inicia a sessão do usuário
func AuthenticateUser(usernameOrEmail, password string) (*User, error) {
	if MongoClient == nil || UserCol == nil {
		return nil, errors.New("banco de dados não está conectado")
	}

	if usernameOrEmail == "" || password == "" {
		return nil, errors.New("usuário e senha são obrigatórios")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	// Busca o usuário por username ou e-mail
	var user User
	err := UserCol.FindOne(ctx, bson.M{
		"$or": []bson.M{
			{"username": usernameOrEmail},
			{"email": usernameOrEmail},
		},
	}).Decode(&user)

	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, errors.New("usuário ou senha incorretos")
		}
		return nil, fmt.Errorf("erro ao buscar usuário: %v", err)
	}

	// Valida a senha contra o hash criptografado
	err = bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password))
	if err != nil {
		return nil, errors.New("usuário ou senha incorretos")
	}

	return &user, nil
}

// GetUser recupera dados do usuário pelo ID
func GetUser(userID string) (*User, error) {
	if MongoClient == nil || UserCol == nil {
		return nil, errors.New("banco de dados não está conectado")
	}

	objID, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return nil, fmt.Errorf("ID de usuário inválido: %v", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var user User
	err = UserCol.FindOne(ctx, bson.M{"_id": objID}).Decode(&user)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, errors.New("usuário não encontrado")
		}
		return nil, err
	}

	return &user, nil
}

// UpdateXP adiciona XP a um usuário e retorna o novo XP dele
func UpdateXP(userID string, xpToAdd int) (int, error) {
	if MongoClient == nil || UserCol == nil {
		return 0, errors.New("banco de dados não está conectado")
	}

	objID, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return 0, fmt.Errorf("ID de usuário inválido: %v", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	filter := bson.M{"_id": objID}
	update := bson.M{"$inc": bson.M{"xp": xpToAdd}}

	// Atualiza e retorna o documento atualizado
	var updatedUser User
	options := options.FindOneAndUpdate().SetReturnDocument(options.After)
	err = UserCol.FindOneAndUpdate(ctx, filter, update, options).Decode(&updatedUser)
	if err != nil {
		return 0, fmt.Errorf("erro ao atualizar XP do usuário: %v", err)
	}

	return updatedUser.XP, nil
}

// GetLeaderboard retorna os usuários ordenados pelo XP (decrescente)
func GetLeaderboard(limit int) ([]UserSummary, error) {
	if MongoClient == nil || UserCol == nil {
		return nil, errors.New("banco de dados não está conectado")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	findOptions := options.Find()
	findOptions.SetSort(bson.D{{Key: "xp", Value: -1}})
	findOptions.SetLimit(int64(limit))

	cursor, err := UserCol.Find(ctx, bson.M{}, findOptions)
	if err != nil {
		return nil, fmt.Errorf("erro ao buscar ranking: %v", err)
	}
	defer cursor.Close(ctx)

	var leaderboard []UserSummary
	for cursor.Next(ctx) {
		var summary UserSummary
		if err := cursor.Decode(&summary); err != nil {
			return nil, fmt.Errorf("erro ao decodificar item do ranking: %v", err)
		}
		leaderboard = append(leaderboard, summary)
	}

	if err := cursor.Err(); err != nil {
		return nil, err
	}

	// Caso o banco esteja vazio, garante que não retorne nulo
	if leaderboard == nil {
		leaderboard = []UserSummary{}
	}

	return leaderboard, nil
}
