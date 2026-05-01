import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.post("/api/search", async (req, res) => {
    try {
      const { city, catLabel } = req.body;
      
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const prompt = `Faça uma pesquisa no Google sobre prestadores de serviço da categoria "${catLabel}" na localização "${city}".
Retorne APENAS um JSON no seguinte formato (sem bloco de código markdown como \`\`\`json, apenas o texto do JSON):
[
  {
    "title": "Nome do Negócio ou Prestador",
    "link": "https://link-encontrado",
    "snippet": "Uma breve descrição do que foi encontrado"
  }
]
Procure retornar de 3 a 5 resultados reais.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });
      
      let text = response.text || "[]";
      // Sanitize possible markdown formatting
      text = text.replace(/```json/g, "").replace(/```/g, "").trim();
      const results = JSON.parse(text);

      res.json({ results });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message || "Erro na busca" });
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
