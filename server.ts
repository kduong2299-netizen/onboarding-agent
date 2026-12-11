import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  extractReadableError,
  handleConverse,
  handleGenerateAboutMe,
  handleHealth,
  handleParseCv,
  handleTextToSpeech,
  handleVoiceTurn,
  type AboutMeBody,
  type ConverseBody,
  type ParseCvBody,
  type TtsBody,
  type VoiceTurnBody,
} from './api/_lib/ajService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '15mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  const result = handleHealth();
  res.status(result.status).json(result.body);
});

// Parse uploaded or pasted CV BEFORE / during AJ onboarding
app.post('/api/aj/parse-cv', async (req, res) => {
  const result = await handleParseCv(req.body as ParseCvBody);
  res.status(result.status).json(result.body);
});

// Voice Turn: Gemini Audio Transcription + Language Auto-Detect + Extraction
app.post('/api/aj/voice-turn', async (req, res) => {
  const result = await handleVoiceTurn(req.body as VoiceTurnBody);
  res.status(result.status).json(result.body);
});

// Text / Quick-Reply Conversational Turn
app.post('/api/aj/converse', async (req, res) => {
  const result = await handleConverse(req.body as ConverseBody);
  res.status(result.status).json(result.body);
});

// ElevenLabs Single-Persona Multilingual Text-to-Speech
app.post('/api/aj/tts', async (req, res) => {
  const result = await handleTextToSpeech((req.body || {}) as TtsBody);
  if (result.status !== 200 || !result.audioBuffer) {
    res.status(result.status).json({ error: result.error || 'Voice synthesis failed.' });
    return;
  }
  res.setHeader('Content-Type', result.contentType || 'audio/mpeg');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(result.audioBuffer);
});

// JANZZ Finish Step: Confirmed-only "About me" generation & instruction editing
app.post('/api/aj/about-me', async (req, res) => {
  const result = await handleGenerateAboutMe(req.body as AboutMeBody);
  res.status(result.status).json(result.body);
});

// Ensure /api/* NEVER falls through to HTML or returns Express HTML error pages
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(
  '/api',
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const { status, message } = extractReadableError(err);
    res.status(status).json({ error: message });
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JANZZ AJ Onboarding Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
