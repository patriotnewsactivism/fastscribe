import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import multer from "multer";
import { OpenAI, AzureOpenAI } from "openai";
import fs from "fs";
import os from "os";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const upload = multer({ dest: os.tmpdir() });

  // Set headers for SharedArrayBuffer (FFmpeg.wasm)
  app.use((req, res, next) => {
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
    next();
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/transcribe", upload.single("audio"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No audio file provided" });
      }
      
      let openai: OpenAI | AzureOpenAI;

      if (process.env.AZURE_OPENAI_API_KEY) {
        if (!process.env.AZURE_OPENAI_ENDPOINT) {
          return res.status(500).json({ 
            error: "Azure OpenAI requires your specific Endpoint URL. Please add AZURE_OPENAI_ENDPOINT to your secrets." 
          });
        }
        openai = new AzureOpenAI({
          apiKey: process.env.AZURE_OPENAI_API_KEY,
          endpoint: process.env.AZURE_OPENAI_ENDPOINT,
          apiVersion: process.env.AZURE_OPENAI_API_VERSION || "2024-02-01",
          deployment: process.env.AZURE_OPENAI_DEPLOYMENT || "whisper",
        });
      } else if (process.env.OPENAI_API_KEY) {
        openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      } else {
        return res.status(500).json({ error: "OPENAI_API_KEY or AZURE_OPENAI_API_KEY is not configured" });
      }

      // OpenAI requires a ReadStream with a known filename/extension to infer the format
      // Multer saves files without extensions. We rename it temporarily.
      const tempFilePath = path.join(os.tmpdir(), `${req.file.filename}.mp3`);
      fs.renameSync(req.file.path, tempFilePath);

      const transcription = await openai.audio.transcriptions.create({
        file: fs.createReadStream(tempFilePath),
        model: "whisper-1",
      });
      
      // Clean up the temp file
      fs.unlinkSync(tempFilePath);
      
      res.json({ text: transcription.text });
    } catch (error: any) {
      console.error("OpenAI Error:", error);
      res.status(500).json({ error: error.message || "Failed to transcribe" });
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
    app.use(express.static(distPath, {
      setHeaders: (res) => {
        res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
        res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
      }
    }));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
