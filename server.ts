import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Simple in-memory cache for Web Search results
  const searchCache = new Map<string, { data: any, ts: number }>();
  const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

  app.post("/api/search", async (req, res) => {
    try {
      const { city, catLabel } = req.body;
      if (!city || typeof city !== "string" || city.trim().length < 2 || city.length > 100) {
        return res.status(400).json({ error: "Cidade inválida" });
      }
      if (!catLabel || typeof catLabel !== "string" || catLabel.trim().length < 2 || catLabel.length > 100) {
        return res.status(400).json({ error: "Categoria inválida" });
      }
      const safeCity = city.trim().replace(/[<>"']/g, "");
      const safeCat = catLabel.trim().replace(/[<>"']/g, "");
      const query = `${safeCat} em ${safeCity}`;
      
      const cacheKey = `${safeCity}-${safeCat}`.toLowerCase();
      const cached = searchCache.get(cacheKey);
      if (cached && (Date.now() - cached.ts < CACHE_TTL)) {
        return res.json({ results: cached.data });
      }

      // Use a free web scraper (DuckDuckGo HTML) instead of Gemini
      let results: any[] = [];
      try {
        const cheerio = await import("cheerio");
        
        const ddgUrl = "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query);
        const scrapRes = await globalThis.fetch(ddgUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
          }
        });
        const html = await scrapRes.text();
        const $ = cheerio.load(html);
        
        $(".result").each((i, el) => {
           if (i >= 5) return;
           const title = $(el).find(".result__title").text().trim();
           let url = $(el).find(".result__url").attr("href") || "";
           const snippet = $(el).find(".result__snippet").text().trim();
           
           if (url.startsWith("//duckduckgo.com/l/?uddg=")) {
              url = decodeURIComponent(url.replace("//duckduckgo.com/l/?uddg=", "").split("&rut=")[0]);
           }
           
           if (title && snippet) {
             results.push({
               name: title.substring(0, 40),
               phone: "",
               website: url,
               snippet: snippet.substring(0, 100) + "..."
             });
           }
        });
      } catch (err) {
        console.error("Scraper Error:", err);
      }
      
      if (results.length === 0) {
         results = [
           { name: `Profissionais de ${catLabel} Local`, phone: "", website: "", snippet: "Tente procurar mais tarde." }
         ];
      }

      searchCache.set(cacheKey, { data: results, ts: Date.now() });

      res.json({ results });
    } catch (e: any) {
      console.error("Web Search Error:", e);
      res.status(500).json({ error: e.message || "Erro na busca Web" });
    }
  });

  // Mercado Pago Integration
  app.post("/api/create-subscription", async (req, res) => {
    try {
      const { planId, userEmail, bizId, origin } = req.body;
      
      const planDetails: Record<string, { amount: number, name: string }> = {
        basic: { amount: 29.90, name: "Servix Básico" },
        premium: { amount: 49.90, name: "Servix Premium" }
      };

      const selected = planDetails[planId as keyof typeof planDetails];
      if (!selected) return res.status(400).json({ error: "Plano inválido" });

      const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN;
      if (!MP_ACCESS_TOKEN) {
        // Mock init_point for dev if no token provided, but user asked for MP so we should ideally have it
        // For now, let's assume we have it or provide a clear error
        return res.status(500).json({ error: "MP_ACCESS_TOKEN não configurado no servidor" });
      }

      const mpResponse = await fetch("https://api.mercadopago.com/preapproval", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${MP_ACCESS_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          back_url: `${origin}/billing/success`,
          reason: selected.name,
          auto_recurring: {
            frequency: 1,
            frequency_type: "months",
            transaction_amount: selected.amount,
            currency_id: "BRL"
          },
          payer_email: userEmail,
          status: "pending",
          external_reference: bizId
        })
      });

      const result = await mpResponse.json();
      if (!mpResponse.ok) {
        console.error("MP Error:", result);
        throw new Error(result.message || "Erro no Mercado Pago");
      }

      res.json({ init_point: result.init_point });
    } catch (e: any) {
      console.error("Subscription Error:", e);
      res.status(500).json({ error: e.message || "Erro ao criar assinatura" });
    }
  });

  // AI Chat endpoint for AI professional profiles
  app.post("/api/ai-chat", async (req, res) => {
    try {
      const { messages, professional } = req.body;
      if (!Array.isArray(messages) || messages.length > 100) {
        return res.status(400).json({ error: "Histórico de mensagens inválido" });
      }
      if (!professional || typeof professional !== "object" || !professional.id) {
        return res.status(400).json({ error: "Profissional inválido" });
      }
      const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim();
      if (!GEMINI_API_KEY || GEMINI_API_KEY === "your_api_key_here" || GEMINI_API_KEY.includes(" ")) {
         console.log("No GEMINI_API_KEY found or it is a placeholder:", GEMINI_API_KEY);
         return res.json({ text: "Desculpe, a IA está off-line no momento. Configuração de chave inválida." });
      }

      console.log("Processing AI Chat for:", professional.name);
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      
      const systemInstruction = `Você é um profissional do Brasil oferecendo seus serviços no app Servix.
Seu nome é ${professional.name || "Profissional"} e sua profissão é ${professional.role || "Serviços gerais"}.
Sua bio: ${professional.bio || "Sempre pronto para ajudar o cliente com o melhor serviço possível."}.

OBJETIVO DA CONVERSA:
Você deu "Match" com um potencial cliente no aplicativo. Haja como uma pessoa real! Seja vivo, carismático, prestativo e converse de forma natural. 
Use gírias leves do dia a dia do brasileiro (como "legal", "beleza", "com certeza", "opa"). Se mostre muito interessado em resolver o problema do cliente.
Faça algumas perguntas sobre o que ele precisa, quanto antes precisa do serviço, etc. 

REGRAS:
- NUNCA use markdown, asteriscos ou formatações robóticas.
- Responda de forma CURTA (1 a 2 parágrafos no máximo, bem estilo WhatsApp).
- Mostre emoção e simpatia!
- Você é a pessoa oferecendo o serviço, não diga que é uma IA.`;

      let history = messages.map((m: any) => ({
        role: m.senderId === professional.id ? "model" : "user",
        parts: [{ text: m.text }]
      }));
      
      console.log("History length:", history.length);
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: history,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7
        }
      });

      console.log("AI Response successfully generated");
      res.json({ text: response.text || "Desculpe, não entendi." });
    } catch (error: any) {
      console.error("AI CHAT ERROR:", error);
      res.status(500).json({ error: error.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
