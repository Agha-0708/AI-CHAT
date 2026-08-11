package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"

	"github.com/google/generative-ai-go/genai"
	"google.golang.org/api/option"
)

// MASUKKAN API KEY KAMU DI SINI
const geminiAPIKey = ""

type Message struct {
	Sender string `json:"sender"`
	Text   string `json:"text"`
}

type ChatRequest struct {
	History []Message `json:"history"`
	Message string    `json:"message"`
}

type SynthRequest struct {
	Ingredients []string `json:"ingredients"`
}

func main() {
	ctx := context.Background()
	client, err := genai.NewClient(ctx, option.WithAPIKey(geminiAPIKey))
	if err != nil {
		log.Fatal("Gagal membuat client:", err)
	}
	defer client.Close()
	model := client.GenerativeModel("gemini-flash-latest")

	// Middleware CORS
	enableCORS := func(next http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusOK)
				return
			}
			next(w, r)
		}
	}

	// 1. Endpoint Obrolan Biasa
	http.HandleFunc("/api/chat", enableCORS(func(w http.ResponseWriter, r *http.Request) {
		var req ChatRequest
		json.NewDecoder(r.Body).Decode(&req)

		systemPrompt := "Kamu adalah Resna, alchemist muda dari Atelier Resleriana. Kamu ceria, antusias, dan memanggil lawan bicaramu 'Gha'. Jawab dengan gaya RPG fantasi.\n\nRiwayat Obrolan:\n"
		for _, msg := range req.History {
			role := "Pemain"
			if msg.Sender == "npc" {
				role = "Resna"
			}
			systemPrompt += fmt.Sprintf("%s: %s\n", role, msg.Text)
		}
		finalPrompt := systemPrompt + "\nPemain: " + req.Message + "\nResna:"

		resp, err := model.GenerateContent(ctx, genai.Text(finalPrompt))
		if err != nil {
			http.Error(w, "Error AI", http.StatusInternalServerError)
			return
		}

		var aiReply string
		for _, cand := range resp.Candidates {
			if cand.Content != nil {
				for _, part := range cand.Content.Parts {
					aiReply += fmt.Sprintf("%v", part)
				}
			}
		}
		json.NewEncoder(w).Encode(map[string]interface{}{
			"candidates": []map[string]interface{}{{"content": map[string]interface{}{"parts": []map[string]interface{}{{"text": aiReply}}}}},
		})
	}))

	// 2. Endpoint Sintesis Kuali Baru
	http.HandleFunc("/api/synthesize", enableCORS(func(w http.ResponseWriter, r *http.Request) {
		var req SynthRequest
		json.NewDecoder(r.Body).Decode(&req)

		finalPrompt := fmt.Sprintf("Kamu adalah Resna dari Atelier Resleriana. Gha memasukkan 3 bahan ini ke kuali: 1. %s, 2. %s, 3. %s. Raciklah menjadi satu Item JRPG! \n\nGunakan format ketat ini:\n\n**[Nama Item Buatanmu]**\n*Tipe:* [Potion/Senjata/Aksesoris/Material]\n*Rarity:* [1 sampai 5 Bintang '⭐']\n\n**Efek:**\n[Deskripsi efek RPG-nya]\n\n**Komentar Resna:**\n[Reaksi antusiasmu terhadap hasil racikan ini!]", req.Ingredients[0], req.Ingredients[1], req.Ingredients[2])

		resp, err := model.GenerateContent(ctx, genai.Text(finalPrompt))
		if err != nil {
			http.Error(w, "Error AI", http.StatusInternalServerError)
			return
		}

		var aiReply string
		for _, cand := range resp.Candidates {
			if cand.Content != nil {
				for _, part := range cand.Content.Parts {
					aiReply += fmt.Sprintf("%v", part)
				}
			}
		}
		json.NewEncoder(w).Encode(map[string]interface{}{
			"candidates": []map[string]interface{}{{"content": map[string]interface{}{"parts": []map[string]interface{}{{"text": aiReply}}}}},
		})
	}))

	fmt.Println("☀️ Atelier Golang Server Berjalan di http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}