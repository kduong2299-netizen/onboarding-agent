import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '15mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isDailyQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('exceeded your current quota') ||
    msg.includes('free_tier_requests') ||
    msg.includes('429')
  );
}

function isTransientCapacityError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('overloaded')
  );
}

function extractReadableError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as { error?: { code?: number; message?: string } };
      if (parsed?.error?.message) {
        const code = parsed.error.code;
        if (code === 429) {
          return {
            status: 429,
            message:
              'Free-tier daily quota reached. Select a billing-enabled API key in AI Studio Settings > Secrets to raise your quota, or try again after the quota window resets.',
          };
        }
        return {
          status: code === 503 ? 503 : 500,
          message: parsed.error.message,
        };
      }
    }
  } catch {
    // ignore JSON parse errors
  }
  return {
    status: raw.includes('429') ? 429 : raw.includes('503') ? 503 : 500,
    message: raw || 'Unable to reach Gemini right now. Please try again in a moment.',
  };
}

async function generateFastJson(
  ai: GoogleGenAI,
  request: {
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    systemInstruction: string;
    responseSchema: NonNullable<Parameters<GoogleGenAI['models']['generateContent']>[0]['config']>['responseSchema'];
  }
) {
  const runModel = (model: string, thinkingLevel: ThinkingLevel) =>
    ai.models.generateContent({
      model,
      contents: request.contents,
      config: {
        systemInstruction: request.systemInstruction,
        thinkingConfig: { thinkingLevel },
        responseMimeType: 'application/json',
        responseSchema: request.responseSchema,
      },
    });

  // Use ultra-fast gemini-3.1-flash-lite first for snappy interactive agent turns,
  // with clean failover to gemini-4-hydrogen on quota or transient capacity spikes.
  try {
    return await runModel('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL);
  } catch (primaryErr) {
    if (isDailyQuotaError(primaryErr)) {
      return await runModel('gemini-4-hydrogen', ThinkingLevel.LOW);
    }
    if (!isTransientCapacityError(primaryErr)) {
      throw primaryErr;
    }

    const fallbacks: Array<{ model: string; thinkingLevel: ThinkingLevel; delayMs: number }> = [
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 250 },
      { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 700 },
    ];
    let lastError: unknown = primaryErr;
    for (const fb of fallbacks) {
      await new Promise((r) => setTimeout(r, fb.delayMs));
      try {
        return await runModel(fb.model, fb.thinkingLevel);
      } catch (err) {
        lastError = err;
        if (!isTransientCapacityError(err)) {
          throw err;
        }
      }
    }
    throw lastError;
  }
}

const CONVERSE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    ajMessage: { type: Type.STRING, description: 'Natural, warm spoken response & next grouped question (2-3 sentences max).' },
    helperText: { type: Type.STRING, description: 'Optional 1-line helpful tip or context note.' },
    extractedFields: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          value: { type: Type.STRING },
          items: { type: Type.ARRAY, items: { type: Type.STRING } },
          confidence: { type: Type.NUMBER },
          needsConfirmation: { type: Type.BOOLEAN },
          needsOntologyDisambiguation: { type: Type.BOOLEAN },
          ontologyCandidates: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                label: { type: Type.STRING },
                category: { type: Type.STRING },
                children: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      label: { type: Type.STRING },
                    },
                    required: ['id', 'label'],
                  },
                },
              },
              required: ['id', 'label', 'category'],
            },
          },
          isIdentifierAttemptedByVoice: { type: Type.BOOLEAN },
          indicatesFirstJob: { type: Type.BOOLEAN },
          impliesVehicle: { type: Type.BOOLEAN },
          impliesMinor: { type: Type.BOOLEAN },
          twoDirectionsDetected: {
            type: Type.OBJECT,
            properties: {
              roleA: { type: Type.STRING },
              roleB: { type: Type.STRING },
            },
            required: ['roleA', 'roleB'],
          },
        },
        required: ['key', 'value', 'confidence', 'needsConfirmation'],
      },
    },
    confirmationsDetected: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'FieldKeys from draftFieldsToVerify that the user explicitly confirmed.',
    },
    nextTargetKeys: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    suggestedReplies: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-3 short tappable user quick replies matching AJ question.',
    },
  },
  required: ['ajMessage', 'extractedFields', 'nextTargetKeys', 'suggestedReplies'],
};

interface ConverseBody {
  userMessage: string;
  inputSource: 'voice' | 'typed';
  market: string;
  language: string;
  activeJourney: 'profile' | 'janzz';
  activeTier: number;
  currentTargetKeys: string[];
  knownFieldsSummary: string;
  missingFieldsSummary: string;
  draftFieldsToVerify: string;
  isSecondJanzz: boolean;
  recentHistory?: Array<{ speaker: string; text: string }>;
}

function buildConverseInstruction(body: ConverseBody): string {
  const languageNames: Record<string, string> = {
    en: 'English',
    id: 'Bahasa Indonesia',
    vi: 'Vietnamese',
    de: 'German',
    fr: 'French',
    it: 'Italian',
  };

  const historyText =
    body.recentHistory && body.recentHistory.length > 0
      ? body.recentHistory.map((h) => `${h.speaker === 'aj' ? 'AJ' : 'User'}: ${h.text}`).join('\n')
      : 'None';

  return `You are AJ, a warm, fast, highly accurate voice-and-text onboarding assistant for JANZZ.
Respond in ${languageNames[body.language] || 'English'} (localized naturally for market ${body.market}).

EXACT VALID FIELD KEYS (use ONLY these exact key strings):
Profile Tier 1: profileName, fullName, residence, contact
Profile Tier 2: streetState, nationalities, highestEducation, links
Profile Tier 3: achievements, memberships, hobbies, placeOfBirth, birthdate
JANZZ Tier 1: occupation, paidExperience, contractType, mainSkills, workPermit, desiredWorkPlace, availability, oralLanguage
JANZZ Tier 2: specializations, functionsRoles, targetIndustries, educationQualification, fullSkillsLevels, writtenLanguage, vehicleMachine, desiredSalary
JANZZ Tier 3: educationDetails, earlierJobs

CRITICAL RULES FROM PRD v3:
1. EXTRACT EVERYTHING MENTIONED: Extract EVERY valid field present in the user's message across both Profile and JANZZ (opportunistic capture), mapping to exact FieldKeys above.
2. VERIFY, DON'T ASK: If there are draft/CV fields listed below and the user agrees/confirms, put those FieldKeys in confirmationsDetected.
3. PURPOSEFUL QUESTIONS: Never read field labels mechanically. Ask 1–3 grouped questions covering missing fields in the current journey (${body.activeJourney}, Tier ${body.activeTier}). Never re-ask a field already in Known Fields.
4. IDENTIFIERS BY VOICE (FR-31): fullName, contact, links must NEVER be accepted as final from speech alone. If inputSource is 'voice' and the user speaks a name, email, phone, or URL, still extract it in extractedFields with isIdentifierAttemptedByVoice=true and ask them to tap the card to confirm/edit via the manual bottom sheet.
5. SENSITIVE FIELDS (FR-60): NEVER ask about religion, maritalStatus, or socialTag.
6. TWO DIRECTIONS (FR-44): If user mentions two distinct job roles at once, set twoDirectionsDetected with roleA & roleB.
7. DYNAMIC TIERS (FR-27): First-job / no paid experience -> indicatesFirstJob=true. Driver / forklift / truck / crane / machine operator -> impliesVehicle=true.
8. ONTOLOGY AMBIGUITY (FR-25): Broad occupation like "nurse", "driver", "developer", "engineer" -> needsOntologyDisambiguation=true with 2-4 ontologyCandidates.
9. Keep ajMessage crisp (1–2 natural sentences max, conversational, adding value).

Current Journey: ${body.activeJourney} (Tier ${body.activeTier})${body.isSecondJanzz ? ' — JANZZ #2 (reuse languages/permit/education, ask only differences).' : ''}
Current Target Fields: ${body.currentTargetKeys.join(', ')}
Already Known / Confirmed Fields: ${body.knownFieldsSummary || 'None yet'}
Draft / CV Fields Waiting Verification: ${body.draftFieldsToVerify || 'None'}
Still Missing in Active Tier: ${body.missingFieldsSummary || 'None — ready for Decision Point!'}
Recent conversation:
${historyText}`;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

// Parse uploaded CV (text, PDF, or image) BEFORE AJ onboarding call (FR-02)
app.post('/api/aj/parse-cv', async (req, res) => {
  try {
    const { fileName, mimeType, base64Data, textContent, market, language } = req.body as {
      fileName: string;
      mimeType: string;
      base64Data?: string;
      textContent?: string;
      market: string;
      language: string;
    };

    const ai = getGeminiClient();

    const systemInstruction = `You are AJ, an onboarding assistant extracting structured Profile and JANZZ job-search fields from a candidate's CV.
Target market: ${market}. UI language: ${language}.
Extract ONLY facts clearly stated in the CV. Never fabricate fields.
Map facts to these exact FieldKeys when present:
Profile keys: fullName, residence (City, Country), contact (email/phone), streetState, nationalities, highestEducation, links, achievements, memberships, hobbies, placeOfBirth, birthdate.
JANZZ keys: occupation (primary target role), paidExperience (summary of relevant paid years & roles), contractType (Permanent/Temporary/Part-time/Internship if stated), mainSkills (comma-separated key skills), workPermit (any work authorizations/visas), desiredWorkPlace, availability, oralLanguage (languages + spoken level), writtenLanguage, specializations, functionsRoles, targetIndustries, educationQualification, desiredSalary, vehicleMachine, educationDetails, earlierJobs.
Also check:
- detectedDirections: if the CV strongly spans 2 distinct target occupations, list them.
- firstJobInferred: true if the person appears to have no paid work experience yet.
- vehicleInferred: true if occupation involves driving, forklift, truck, or heavy machinery.
Return clean JSON matching the schema.`;

    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
    if (base64Data && mimeType) {
      parts.push({
        inlineData: {
          mimeType: mimeType.split(';')[0] || 'application/pdf',
          data: base64Data,
        },
      });
    }
    parts.push({
      text: textContent
        ? `Extract candidate fields from this CV (${fileName}):\n\n${textContent}`
        : `Extract candidate fields from the attached CV document (${fileName}).`,
    });

    const response = await generateFastJson(ai, {
      contents: { parts },
      systemInstruction,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING, description: '1-sentence warm summary of what AJ found in the CV.' },
          candidateName: { type: Type.STRING },
          extracted: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                value: { type: Type.STRING },
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
                confidence: { type: Type.NUMBER },
              },
              required: ['key', 'value', 'confidence'],
            },
          },
          detectedDirections: { type: Type.ARRAY, items: { type: Type.STRING } },
          firstJobInferred: { type: Type.BOOLEAN },
          vehicleInferred: { type: Type.BOOLEAN },
        },
        required: ['summary', 'extracted'],
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    res.status(status).json({ error: message });
  }
});

// High-accuracy Voice Turn: Gemini Audio Transcription + Fast Agent Extraction in 1 round-trip
app.post('/api/aj/voice-turn', async (req, res) => {
  try {
    const body = req.body as ConverseBody & {
      audioBase64?: string;
      mimeType?: string;
      browserTranscript?: string;
    };

    const ai = getGeminiClient();
    let transcript = (body.browserTranscript || '').trim();

    if (body.audioBase64) {
      const cleanMime = (body.mimeType || 'audio/webm').split(';')[0] || 'audio/webm';
      const audioPart = {
        inlineData: {
          mimeType: cleanMime,
          data: body.audioBase64,
        },
      };
      const transcribePrompt =
        'Transcribe this spoken audio accurately in its original language(s) (English, Bahasa Indonesia, Vietnamese, German, French, or Italian). Return ONLY the exact spoken words, or an empty string if silent.';

      try {
        const trResp = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: { parts: [audioPart, { text: transcribePrompt }] },
        });
        const geminiText = (trResp.text ?? '').trim();
        if (geminiText) {
          transcript = geminiText;
        }
      } catch (trErr) {
        // Fallback to multimodal flash-lite if transcribe model hits transient error or lacks audio support
        if (!transcript) {
          try {
            const altResp = await ai.models.generateContent({
              model: 'gemini-3.1-flash-lite',
              contents: { parts: [audioPart, { text: transcribePrompt }] },
              config: { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } },
            });
            transcript = (altResp.text ?? '').trim();
          } catch {
            if (!transcript) throw trErr;
          }
        }
      }
    }

    if (!transcript) {
      res.status(200).json({
        transcript: '',
        turn: null,
      });
      return;
    }

    const systemInstruction = buildConverseInstruction({
      ...body,
      userMessage: transcript,
      inputSource: 'voice',
    });

    const turnResp = await generateFastJson(ai, {
      contents: `Input source: voice\nUser said: "${transcript}"`,
      systemInstruction,
      responseSchema: CONVERSE_RESPONSE_SCHEMA,
    });

    const parsedTurn = JSON.parse((turnResp.text ?? '{}').trim());
    res.json({ transcript, turn: parsedTurn });
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    res.status(status).json({ error: message });
  }
});

// Text / Quick-Reply Conversational Turn
app.post('/api/aj/converse', async (req, res) => {
  try {
    const body = req.body as ConverseBody;
    const ai = getGeminiClient();
    const systemInstruction = buildConverseInstruction(body);

    const response = await generateFastJson(ai, {
      contents: `Input source: ${body.inputSource}\nUser said: "${body.userMessage}"`,
      systemInstruction,
      responseSchema: CONVERSE_RESPONSE_SCHEMA,
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    res.status(status).json({ error: message });
  }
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
