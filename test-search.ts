import { GoogleGenAI } from "@google/genai";
async function run() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: 'Pesquise no google sobre padarias em sao paulo',
    config: {
      tools: [{ googleSearch: {} }]
    }
  });
  console.log(response.text);
}
run();
