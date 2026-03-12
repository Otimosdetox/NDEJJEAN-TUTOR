import express from "express";
import path from "path";
import { fileURLToPath } from 'url';
import serverless from 'serverless-http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Health check
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Prevent favicon 404s
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Serve static files from 'public' directory
// Note: process.cwd() is the root on Vercel
app.use(express.static(path.join(process.cwd(), 'public')));

// Ollama Proxy
app.post("/api/ollama/:path", async (req, res) => {
  const { path: apiPath } = req.params;
  const { ollamaUrl, ...body } = req.body;
  try {
    const response = await fetch(`${ollamaUrl}/api/${apiPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to connect to Ollama" });
  }
});

// Fallback to index.html for SPA behavior
app.get("*", (req, res) => {
  res.sendFile(path.join(process.cwd(), 'public', 'index.html'));
});

// Export the app for Vercel
export default app;

// Export the handler for Netlify
export const handler = serverless(app);

// Only listen if not running on Vercel or Netlify
if (process.env.NODE_ENV !== 'production' || (!process.env.VERCEL && !process.env.NETLIFY)) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
