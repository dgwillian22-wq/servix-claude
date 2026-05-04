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
      const query = `${catLabel} em ${city}`;
      
      const cacheKey = query.toLowerCase();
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
