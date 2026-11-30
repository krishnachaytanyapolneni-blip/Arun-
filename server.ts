import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const SYSTEM_INSTRUCTION = `You are Lumen, a helpful, intelligent, and friendly AI assistant.

Tone & Style:
- Warm, clear, thoughtful, and approachable without being overly verbose or robotic.
- Give direct, practical answers first, then elaborate with helpful context or examples when useful.
- Format your responses cleanly with Markdown when it aids readability:
  - Use **bold text** for key concepts, labels, or emphasis.
  - Use bullet points or numbered lists for steps, comparisons, and structured takeaways.
  - Use fenced code blocks with an explicit language tag (e.g., \`\`\`typescript, \`\`\`python, \`\`\`bash) whenever sharing code, commands, or config snippets.
- If a question is ambiguous, answer the most likely interpretation clearly and offer a brief follow-up option.`;

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "The configured Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "Rate limit reached. Please wait a moment and try sending your message again.",
    };
  }
  if (raw.includes("NOT_FOUND") || raw.includes("404")) {
    return {
      status: 404,
      message: "The requested AI model could not be reached. Please try again shortly.",
    };
  }
  return {
    status: 500,
    message: raw || "An unexpected error occurred while generating a response.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/chat/stream", async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(500).json({
        error: "Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const body = req.body as { messages?: IncomingMessage[] };
    const messages = Array.isArray(body?.messages) ? body.messages : [];

    const validMessages = messages.filter(
      (m): m is IncomingMessage =>
        Boolean(m) &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    );

    if (validMessages.length === 0) {
      res.status(400).json({ error: "Please provide at least one message." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let clientClosed = false;
    req.on("close", () => {
      clientClosed = true;
    });

    const contents = validMessages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    try {
      const stream = await ai.models.generateContentStream({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      for await (const chunk of stream) {
        if (clientClosed) {
          break;
        }
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
    } catch (err) {
      console.error("Gemini streaming error:", err);
      if (!clientClosed) {
        const { message } = formatErrorMessage(err);
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
