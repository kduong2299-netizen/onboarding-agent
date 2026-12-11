import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

export interface ConverseBody {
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

export interface ParseCvBody {
  fileName: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
  market: string;
  language: string;
}

export interface VoiceTurnBody extends ConverseBody {
  audioBase64?: string;
  mimeType?: string;
  browserTranscript?: string;
}

export interface AboutMeBody {
  confirmedFields: Array<{ key: string; label: string; value: string }>;
  existingAboutMe?: string;
  instruction?: string;
  market: string;
  language: string;
}

export interface TtsBody {
  text: string;
  language?: string;
}

export interface TtsBinaryResult {
  status: number;
  audioBuffer?: Buffer;
  contentType?: string;
  error?: string;
}

export interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
}

export interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse;
  json?: (data: unknown) => void;
}

function resolveGeminiApiKey(): string | null {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    process.env.GOOGLE_GEMINI_API_KEY,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    const cleaned = raw.trim().replace(/^['"]|['"]$/g, '');
    if (cleaned && cleaned !== 'MY_GEMINI_API_KEY') {
      return cleaned;
    }
  }
  return null;
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is missing on the server. In Vercel, open Project Settings → Environment Variables, add GEMINI_API_KEY (checked for Production & Preview), and redeploy.'
    );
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

export function extractReadableError(err: unknown): { status: number; message: string } {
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
              'Free-tier daily quota reached. Select a billing-enabled API key in AI Studio Settings > Secrets (or Vercel Environment Variables) to raise your quota, or try again after the quota window resets.',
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
    responseSchema: NonNullable<
      Parameters<GoogleGenAI['models']['generateContent']>[0]['config']
    >['responseSchema'];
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
    ajMessage: {
      type: Type.STRING,
      description: 'Natural, warm spoken response & next grouped question (2 sentences max).',
    },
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

  return `You are AJ, a warm, human-centered conversational onboarding assistant for JANZZ.
Respond in ${languageNames[body.language] || 'English'} (localized naturally for market ${body.market}).

EXACT VALID FIELD KEYS (use ONLY these exact key strings):
Profile Essentials: profileName, fullName, residence, contact
Profile Additional: streetState, nationalities, highestEducation, links
Profile Background: achievements, memberships, hobbies, placeOfBirth, birthdate
JANZZ Essentials: occupation, paidExperience, contractType, mainSkills, workPermit, desiredWorkPlace, availability, oralLanguage
JANZZ Additional: specializations, functionsRoles, targetIndustries, educationQualification, fullSkillsLevels, writtenLanguage, vehicleMachine, desiredSalary
JANZZ Background: educationDetails, earlierJobs

CRITICAL RULES:
1. EXTRACT EVERYTHING MENTIONED: Extract EVERY valid field present in the user's message across both Profile and JANZZ (opportunistic capture), mapping to exact FieldKeys above.
2. JOURNEY-END CONFIRMATION: Do NOT ask the user to confirm individual fields one by one during conversation. Every extracted value is saved directly to the form; the user confirms the complete Profile or JANZZ journey at the end of that journey.
3. PURPOSEFUL QUESTIONS: Never sound like a voice-controlled form. Ask 1–2 grouped natural questions covering missing fields in the current journey (${body.activeJourney}, priority ${body.activeTier}). Never re-ask a field already in Known Fields.
4. IDENTIFIERS BY VOICE: For fullName, contact, or links spoken by voice (inputSource === 'voice'), extract them with isIdentifierAttemptedByVoice=true and briefly remind the user to verify the spelling in the form before confirming their Profile at the end.
5. SENSITIVE FIELDS: NEVER ask about religion, maritalStatus, or socialTag.
6. TWO DIRECTIONS: If user mentions two distinct job roles at once, set twoDirectionsDetected with roleA & roleB.
7. DYNAMIC PRIORITY: First-job / no paid experience -> indicatesFirstJob=true. Driver / forklift / truck / crane / machine operator -> impliesVehicle=true.
8. ONTOLOGY AMBIGUITY: Broad occupation like "nurse", "driver", "developer", "engineer" -> needsOntologyDisambiguation=true with 2-4 ontologyCandidates.
9. USER-FACING VOCABULARY: NEVER mention "Tier 1", "Tier 2", "Tier 3", "T1/T2/T3", "cards", or "bottom sheet" in ajMessage or suggestedReplies. Refer naturally to "essentials", "details", and "the form".
10. Keep ajMessage crisp (1–2 natural sentences max).

Current Journey: ${body.activeJourney} (Priority ${body.activeTier})${body.isSecondJanzz ? ' — JANZZ #2+ (shared fields may already be reused; ask only what differs for this role).' : ''}
Current Target Fields: ${(body.currentTargetKeys || []).join(', ')}
Already Filled Fields: ${body.knownFieldsSummary || 'None yet'}
Still Missing in Current Essentials: ${body.missingFieldsSummary || 'None — ready for Decision Point!'}
Recent conversation:
${historyText}`;
}

function resolveElevenLabsApiKey(): string | null {
  const raw = process.env.ELEVENLABS_API_KEY;
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^['"]|['"]$/g, '');
  if (!cleaned || cleaned === 'MY_ELEVENLABS_API_KEY') {
    return null;
  }
  return cleaned;
}

const DEFAULT_PERSONA_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL';
const ALLOWED_TTS_LANGUAGES = new Set(['en', 'id', 'vi', 'de', 'fr', 'it']);
let cachedAccountVoiceId: string | null = null;

function resolveConfiguredVoiceId(): string {
  const raw = process.env.ELEVENLABS_VOICE_ID?.trim().replace(/^['"]|['"]$/g, '');
  if (raw && /^[a-zA-Z0-9_-]{6,64}$/.test(raw)) {
    return raw;
  }
  return cachedAccountVoiceId || DEFAULT_PERSONA_VOICE_ID;
}

async function fetchFirstAvailableVoiceId(apiKey: string): Promise<string | null> {
  try {
    const resp = await fetch('https://api.elevenlabs.io/v1/voices', {
      method: 'GET',
      headers: {
        'xi-api-key': apiKey,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { voices?: Array<{ voice_id?: string }> };
    const firstId = data.voices?.find((v) => typeof v.voice_id === 'string' && v.voice_id.trim())?.voice_id;
    if (firstId) {
      cachedAccountVoiceId = firstId.trim();
      return cachedAccountVoiceId;
    }
    return null;
  } catch {
    return null;
  }
}

export async function handleTextToSpeech(body: TtsBody): Promise<TtsBinaryResult> {
  const apiKey = resolveElevenLabsApiKey();
  if (!apiKey) {
    return {
      status: 503,
      error: 'ELEVENLABS_API_KEY is not configured on the server.',
    };
  }

  const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!rawText) {
    return { status: 400, error: 'Text is required for speech synthesis.' };
  }
  const cleanText = rawText.slice(0, 2500);

  const requestedLang = typeof body?.language === 'string' ? body.language.trim().toLowerCase() : 'en';
  const languageCode = ALLOWED_TTS_LANGUAGES.has(requestedLang) ? requestedLang : 'en';

  const synthesizeWithVoice = async (voiceId: string) => {
    return fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: 'eleven_flash_v2_5',
          language_code: languageCode,
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.78,
            style: 0.12,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(15000),
      }
    );
  };

  try {
    let voiceId = resolveConfiguredVoiceId();
    let resp = await synthesizeWithVoice(voiceId);

    // If the default pre-made voice isn't enabled on this ElevenLabs account, discover the first available voice once.
    if ((resp.status === 400 || resp.status === 404) && !process.env.ELEVENLABS_VOICE_ID) {
      const discovered = await fetchFirstAvailableVoiceId(apiKey);
      if (discovered && discovered !== voiceId) {
        voiceId = discovered;
        resp = await synthesizeWithVoice(voiceId);
      }
    }

    if (!resp.ok) {
      if (resp.status === 401 || resp.status === 403) {
        return { status: resp.status, error: 'ElevenLabs API key was rejected.' };
      }
      if (resp.status === 429) {
        return { status: 429, error: 'ElevenLabs quota or rate limit reached.' };
      }
      return { status: resp.status >= 500 ? 502 : resp.status, error: `ElevenLabs TTS failed (HTTP ${resp.status}).` };
    }

    const arrayBuf = await resp.arrayBuffer();
    return {
      status: 200,
      audioBuffer: Buffer.from(arrayBuf),
      contentType: 'audio/mpeg',
    };
  } catch {
    return {
      status: 502,
      error: 'Unable to reach ElevenLabs voice synthesis service right now.',
    };
  }
}

export function handleHealth(): ApiResult {
  return {
    status: 200,
    body: {
      ok: true,
      hasKey: Boolean(resolveGeminiApiKey()),
      hasElevenLabsKey: Boolean(resolveElevenLabsApiKey()),
    },
  };
}

export async function handleParseCv(body: ParseCvBody): Promise<ApiResult> {
  try {
    const ai = getGeminiClient();

    const systemInstruction = `You are AJ, an onboarding assistant extracting structured Profile and JANZZ job-search fields from a candidate's CV (PRD v4).
Target market: ${body.market}. UI language: ${body.language}.
Extract ONLY facts clearly stated in the CV. Never fabricate fields.
Map facts to these exact FieldKeys when present:
Profile keys: fullName, residence (City, Country), contact (email/phone), streetState, nationalities, highestEducation, links, achievements, memberships, hobbies, placeOfBirth, birthdate.
JANZZ keys: occupation (primary target role), paidExperience (summary of relevant paid years & roles), contractType (Permanent/Temporary/Part-time/Internship if stated), mainSkills (comma-separated key skills), workPermit (any work authorizations/visas), desiredWorkPlace, availability, oralLanguage (languages + spoken level), writtenLanguage, specializations, functionsRoles, targetIndustries, educationQualification, desiredSalary, vehicleMachine, educationDetails, earlierJobs.
Also check:
- For any ambiguous, conflicting, or partial information (e.g., overlapping dates, multiple target cities, unverified work permit wording, or inferred contract type), set confidence < 0.75, needsCheck=true, and a short checkReason (e.g. "Multiple locations listed — confirm preferred city").
- summary: Start naturally for "Here's what I found" in 1 warm sentence summarizing the candidate's main profile + role highlights.
- detectedDirections: if the CV strongly spans 2 distinct target occupations, list them.
- firstJobInferred: true if the person appears to have no paid work experience yet.
- vehicleInferred: true if occupation involves driving, forklift, truck, or heavy machinery.
Return clean JSON matching the schema.`;

    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
    if (body.base64Data && body.mimeType) {
      parts.push({
        inlineData: {
          mimeType: body.mimeType.split(';')[0] || 'application/pdf',
          data: body.base64Data,
        },
      });
    }
    parts.push({
      text: body.textContent
        ? `Extract candidate fields from this CV (${body.fileName}):\n\n${body.textContent}`
        : `Extract candidate fields from the attached CV document (${body.fileName}).`,
    });

    const response = await generateFastJson(ai, {
      contents: { parts },
      systemInstruction,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: {
            type: Type.STRING,
            description: '1-sentence warm "Here\'s what I found" summary of what AJ extracted from the CV.',
          },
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
                needsCheck: { type: Type.BOOLEAN },
                checkReason: { type: Type.STRING },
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

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    return { status: 200, body: parsed };
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    return { status, body: { error: message } };
  }
}

const VALID_APP_LANGS = new Set(['en', 'id', 'vi', 'de', 'fr', 'it']);

export async function handleVoiceTurn(body: VoiceTurnBody): Promise<ApiResult> {
  try {
    const ai = getGeminiClient();
    let transcript = (body.browserTranscript || '').trim();
    let detectedLanguage = VALID_APP_LANGS.has(body.language) ? body.language : 'en';

    if (body.audioBase64) {
      const cleanMime = (body.mimeType || 'audio/webm').split(';')[0] || 'audio/webm';
      const audioPart = {
        inlineData: {
          mimeType: cleanMime,
          data: body.audioBase64,
        },
      };
      const transcribePrompt = `Transcribe this spoken audio accurately in its original language(s) and identify the primary spoken language code among: en, id, vi, de, fr, it. Return JSON with { transcript, detectedLanguage }. If silent or unintelligible, return empty transcript.`;

      const transcribeSchema = {
        type: Type.OBJECT,
        properties: {
          transcript: { type: Type.STRING },
          detectedLanguage: { type: Type.STRING },
        },
        required: ['transcript', 'detectedLanguage'],
      };

      try {
        const trResp = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: { parts: [audioPart, { text: transcribePrompt }] },
          config: {
            responseMimeType: 'application/json',
            responseSchema: transcribeSchema,
          },
        });
        const parsedTr = JSON.parse((trResp.text ?? '{}').trim()) as {
          transcript?: string;
          detectedLanguage?: string;
        };
        if (parsedTr.transcript?.trim()) {
          transcript = parsedTr.transcript.trim();
        }
        if (parsedTr.detectedLanguage && VALID_APP_LANGS.has(parsedTr.detectedLanguage)) {
          detectedLanguage = parsedTr.detectedLanguage;
        }
      } catch (trErr) {
        if (!transcript) {
          try {
            const altResp = await ai.models.generateContent({
              model: 'gemini-3.1-flash-lite',
              contents: { parts: [audioPart, { text: transcribePrompt }] },
              config: {
                thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
                responseMimeType: 'application/json',
                responseSchema: transcribeSchema,
              },
            });
            const parsedAlt = JSON.parse((altResp.text ?? '{}').trim()) as {
              transcript?: string;
              detectedLanguage?: string;
            };
            transcript = (parsedAlt.transcript || '').trim();
            if (parsedAlt.detectedLanguage && VALID_APP_LANGS.has(parsedAlt.detectedLanguage)) {
              detectedLanguage = parsedAlt.detectedLanguage;
            }
          } catch {
            if (!transcript) throw trErr;
          }
        }
      }
    }

    if (!transcript) {
      return {
        status: 200,
        body: {
          transcript: '',
          detectedLanguage,
          turn: null,
        },
      };
    }

    const activeLang = VALID_APP_LANGS.has(detectedLanguage) ? detectedLanguage : body.language;
    const systemInstruction = buildConverseInstruction({
      ...body,
      language: activeLang,
      userMessage: transcript,
      inputSource: 'voice',
    });

    const turnResp = await generateFastJson(ai, {
      contents: `Input source: voice\nDetected speech language: ${activeLang}\nUser said: "${transcript}"`,
      systemInstruction,
      responseSchema: CONVERSE_RESPONSE_SCHEMA,
    });

    const parsedTurn = JSON.parse((turnResp.text ?? '{}').trim()) as Record<string, unknown>;
    return {
      status: 200,
      body: { transcript, detectedLanguage: activeLang, turn: parsedTurn },
    };
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    return { status, body: { error: message } };
  }
}

export async function handleConverse(body: ConverseBody): Promise<ApiResult> {
  try {
    const ai = getGeminiClient();
    const systemInstruction = buildConverseInstruction(body);

    const response = await generateFastJson(ai, {
      contents: `Input source: ${body.inputSource}\nUser said: "${body.userMessage}"`,
      systemInstruction,
      responseSchema: CONVERSE_RESPONSE_SCHEMA,
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    return { status: 200, body: parsed };
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    return { status, body: { error: message } };
  }
}

export async function handleGenerateAboutMe(body: AboutMeBody): Promise<ApiResult> {
  try {
    const ai = getGeminiClient();
    const confirmedList = (body.confirmedFields || [])
      .filter((f) => f && f.value && f.value.trim())
      .map((f) => `- ${f.key} (${f.label}): ${f.value}`)
      .join('\n');

    if (!confirmedList) {
      return {
        status: 400,
        body: {
          error: 'Confirm at least a few Profile or JANZZ essentials before generating About me.',
        },
      };
    }

    const languageNames: Record<string, string> = {
      en: 'English',
      id: 'Bahasa Indonesia',
      vi: 'Vietnamese',
      de: 'German',
      fr: 'French',
      it: 'Italian',
    };

    const systemInstruction = `You are AJ, helping a job candidate write a warm, authentic first-person "About me" summary for employers on JANZZ (PRD v4).
Write in ${languageNames[body.language] || 'English'} (localized for market ${body.market}).

STRICT GROUNDING RULES:
1. Use ONLY the confirmed facts provided below. NEVER invent degrees, years, employers, licenses, or soft claims not backed by these confirmed facts.
2. Write 2–4 concise, clear first-person sentences ("I am...", "I bring..."). Human, confident, and practical—no corporate buzzwords or fluff.
3. Return usedFieldKeys containing ONLY the exact keys from the provided confirmed list that you referenced in the summary.`;

    const promptText = body.instruction && body.existingAboutMe
      ? `Confirmed Profile & JANZZ facts (ONLY source of truth):\n${confirmedList}\n\nCurrent draft:\n"${body.existingAboutMe}"\n\nUser instruction to revise the draft:\n"${body.instruction}"`
      : `Confirmed Profile & JANZZ facts (ONLY source of truth):\n${confirmedList}\n\nGenerate a fresh, natural first-person "About me" summary using only these confirmed facts.`;

    const response = await generateFastJson(ai, {
      contents: promptText,
      systemInstruction,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          aboutMe: { type: Type.STRING },
          usedFieldKeys: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['aboutMe', 'usedFieldKeys'],
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    return { status: 200, body: parsed };
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    return { status, body: { error: message } };
  }
}

export async function readJsonBody<T>(req: ServerlessRequest): Promise<T> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return (req.body.trim() ? JSON.parse(req.body) : {}) as T;
    }
    if (Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf8');
      return (str.trim() ? JSON.parse(str) : {}) as T;
    }
    return req.body as T;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return (raw ? JSON.parse(raw) : {}) as T;
}

export function sendJson(res: ServerlessResponse, status: number, body: unknown): void {
  if (typeof res.status === 'function') {
    const target = res.status(status);
    if (target && typeof target.json === 'function') {
      target.json(body);
      return;
    }
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}
