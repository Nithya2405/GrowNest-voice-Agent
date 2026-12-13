import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
const VALID_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);

const apiKey = process.env.GEMINI_API_KEY?.trim();
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// speechMetadata and speechConfig require v1beta
const ttsAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface HistoryItem {
  speaker: 'agent' | 'customer';
  text: string;
}

interface ReplyRequestBody {
  message?: string;
  language?: 'en' | 'ta';
  agentName?: string;
  businessType?: string;
  customPrompt?: string;
  customerContext?: {
    name?: string;
    company?: string;
    city?: string;
    status?: string;
  } | null;
  history?: HistoryItem[];
}

interface QualifyRequestBody {
  customerName?: string;
  phone?: string;
  city?: string;
  language?: 'en' | 'ta';
  transcript?: HistoryItem[];
}

interface TtsRequestBody {
  text?: string;
  spokenText?: string;
  language?: 'en' | 'ta';
  voiceName?: string;
}

interface TranscribeRequestBody {
  audioBase64?: string;
  mimeType?: string;
  language?: 'en' | 'ta';
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Gemini API key is invalid or unauthorized. Check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Upstream Gemini request failed.',
  };
}

function parseJsonSafely(raw: string): Record<string, unknown> {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]) as Record<string, unknown>;
    }
    throw new Error('Model returned non-JSON output.');
  }
}

async function generateWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('API_KEY_INVALID') || msg.includes('403') || attempt === retries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function hasTamilScript(value: string): boolean {
  return /[\u0B80-\u0BFF]/.test(value);
}

async function normalizeTamilForTts(text: string): Promise<string> {
  if (!ai) return text;
  if (hasTamilScript(text)) return text;

  const response = await generateWithRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Convert this conversational Tanglish line into natural spoken Tamil script suitable for a South Indian voice AI speaker. Keep natural English product/business loanwords (like Growth plan, seats, demo, GrowNest AI, rupees) intact, replace "₹" with "rupees", and do not add extra commentary:\n\n${text}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );
  return response.text?.trim() || text;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(ai),
      model: GEMINI_MODEL,
      ttsModel: TTS_MODEL,
      transcribeModel: TRANSCRIBE_MODEL,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/conversations/reply', async (req: Request, res: Response) => {
    try {
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
        });
        return;
      }

      const body = (req.body ?? {}) as ReplyRequestBody;
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }

      const language = body.language === 'ta' ? 'ta' : 'en';
      const agentName = body.agentName?.trim() || 'GrowNest AI Assistant';
      const businessType = body.businessType?.trim() || 'Multi-city SMB & Enterprise';
      const customer = body.customerContext;
      const history = Array.isArray(body.history) ? body.history.slice(-14) : [];

      const customerSummary = customer?.name
        ? `Caller: ${customer.name}${customer.company ? `, Company: ${customer.company}` : ''}${customer.city ? `, City: ${customer.city}` : ''}${customer.status ? `, CRM Status: ${customer.status}` : ''}.`
        : 'Caller: Unregistered prospect.';

      const transcriptLines = history
        .map((item) => `${item.speaker === 'agent' ? 'Agent' : 'Customer'}: ${item.text}`)
        .join('\n');

      const prompt = transcriptLines
        ? `Conversation so far:\n${transcriptLines}\nCustomer: ${message}\nAgent:`
        : `Customer: ${message}\nAgent:`;

      if (language === 'ta') {
        const systemInstruction = [
          `You are ${agentName}, a warm, natural human-sounding voice specialist for GrowNest AI (${businessType}).`,
          'GrowNest AI provides automated English and Tamil AI voice agents, CRM sync, and lead qualification starting with Starter (12,000 rupees per month, 2 seats) and Growth (25,000 rupees per month, 10 seats, bilingual Tamil + English) plans, plus custom Enterprise plans.',
          customerSummary,
          'Return JSON with two exact fields:',
          '1. "transcriptText": Your reply written in natural, friendly everyday Tanglish (conversational spoken Tamil using only Latin/English letters — NEVER Tamil Unicode script, e.g., "Kandippa Priya! Ungalukku 10 seats irukkura Growth plan romba super-a irukkum, month-ku ₹25,000 varum. Idha eppo start panna plan panreenga?").',
          '2. "spokenText": The exact same reply written in natural everyday spoken Tamil script mixed with natural English words (like Growth plan, seats, demo, GrowNest AI) and numbers/currency spelled clearly in words (e.g., "25,000 rupees" instead of "₹25,000") so a neural Tamil TTS voice pronounces it super naturally and clearly like a real Chennai/Coimbatore human agent.',
          'Keep it concise (1 to 3 warm spoken sentences), plain text only, and naturally ask a helpful follow-up question when appropriate.',
          body.customPrompt?.trim() ? `Additional guidance: ${body.customPrompt.trim()}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const response = await generateWithRetry(() =>
          ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: prompt,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  transcriptText: { type: Type.STRING },
                  spokenText: { type: Type.STRING },
                },
                required: ['transcriptText', 'spokenText'],
              },
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.LOW,
              },
            },
          })
        );

        const parsed = parseJsonSafely(response.text?.trim() || '{}');
        const reply = String(parsed.transcriptText || '').trim();
        const spokenText = String(parsed.spokenText || '').trim() || reply;
        if (!reply) {
          res.status(502).json({ error: 'Gemini returned an empty reply.' });
          return;
        }

        res.json({
          reply,
          spokenText,
          model: GEMINI_MODEL,
        });
        return;
      }

      const systemInstruction = [
        `You are ${agentName}, a warm, natural human-sounding voice specialist for GrowNest AI (${businessType}).`,
        'GrowNest AI provides automated English and Tamil AI voice agents, CRM sync, and lead qualification starting with Starter (₹12,000/mo, 2 seats) and Growth (₹25,000/mo, 10 seats, bilingual Tamil + English) plans, plus custom Enterprise plans.',
        customerSummary,
        'Respond in warm, conversational Indian business English. Keep responses concise (1 to 3 short spoken sentences), plain text only (no markdown bullets or asterisks), and naturally gather qualification info (requirement, seat count or budget, timeline, or callback preference) when helpful.',
        body.customPrompt?.trim() ? `Additional guidance: ${body.customPrompt.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        })
      );

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini returned an empty reply.' });
        return;
      }

      res.json({
        reply,
        spokenText: reply.replace(/₹\s*([\d,]+)/g, '$1 rupees'),
        model: GEMINI_MODEL,
      });
    } catch (err) {
      const details = extractErrorDetails(err);
      res.status(details.status).json({ error: details.message });
    }
  });

  app.post('/api/voice/tts', async (req: Request, res: Response) => {
    try {
      if (!ttsAi) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const body = (req.body ?? {}) as TtsRequestBody;
      const rawText = typeof body.text === 'string' ? body.text.trim() : '';
      const rawSpoken = typeof body.spokenText === 'string' ? body.spokenText.trim() : '';
      const language = body.language === 'ta' ? 'ta' : 'en';
      const voiceName =
        body.voiceName && VALID_VOICES.has(body.voiceName) ? body.voiceName : 'Zephyr';

      const baseText = rawSpoken || rawText;
      if (!baseText) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const speechInput =
        language === 'ta' && !rawSpoken
          ? await normalizeTamilForTts(baseText)
          : baseText.replace(/₹\s*([\d,]+)/g, '$1 rupees');

      const style =
        language === 'ta'
          ? 'Warm, friendly, natural South Indian voice speaking fluent conversational Tamil and English clearly at a relaxed human pace'
          : 'Warm, friendly, articulate conversational voice speaking natural Indian English at a relaxed human pace';

      const ttsResponse = await generateWithRetry(() =>
        ttsAi.models.generateContent({
          model: TTS_MODEL,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: speechInput,
                  speechMetadata: { style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        })
      );

      const inlineData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inlineData?.data) {
        res.status(502).json({ error: 'TTS model returned no audio data.' });
        return;
      }

      res.json({
        audioBase64: inlineData.data,
        mimeType: inlineData.mimeType || 'audio/wav',
        voiceName,
      });
    } catch (err) {
      const details = extractErrorDetails(err);
      res.status(details.status).json({ error: details.message });
    }
  });

  app.post('/api/voice/transcribe', async (req: Request, res: Response) => {
    try {
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const body = (req.body ?? {}) as TranscribeRequestBody;
      const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : 'audio/webm';
      const language = body.language === 'ta' ? 'ta' : 'en';

      if (!audioBase64) {
        res.status(400).json({ error: 'Audio recording data is required.' });
        return;
      }

      const instruction =
        language === 'ta'
          ? 'Transcribe this caller audio accurately. If the caller speaks Tamil or Tanglish, output the transcription strictly in natural readable Tanglish (Tamil written in Roman/English letters, e.g., "Vanakkam, enaku 10 seats irukkura plan pathi theriyanum") — never output Tamil Unicode script. Output only the spoken transcript text.'
          : 'Transcribe this caller audio accurately in plain English. Output only the spoken transcript text.';

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: TRANSCRIBE_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
              { text: instruction },
            ],
          },
        })
      );

      res.json({
        transcript: response.text?.trim() || '',
      });
    } catch (err) {
      const details = extractErrorDetails(err);
      res.status(details.status).json({ error: details.message });
    }
  });

  app.post('/api/conversations/qualify', async (req: Request, res: Response) => {
    try {
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.',
        });
        return;
      }

      const body = (req.body ?? {}) as QualifyRequestBody;
      const transcript = Array.isArray(body.transcript) ? body.transcript : [];
      if (transcript.length === 0) {
        res.status(400).json({ error: 'Transcript messages are required for lead qualification.' });
        return;
      }

      const formattedTranscript = transcript
        .map((item) => `${item.speaker === 'agent' ? 'Agent' : 'Customer'}: ${item.text}`)
        .join('\n');

      const prompt = [
        `Analyze this sales/support call transcript for ${body.customerName || 'Customer'} (${body.phone || 'Unknown'}, City: ${body.city || 'Unknown'}, Language: ${body.language === 'ta' ? 'Tamil (Tanglish)' : 'English'}).`,
        'Extract structured CRM lead qualification fields and a concise 2-sentence call summary in English.',
        '',
        formattedTranscript,
      ].join('\n');

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a CRM revenue intelligence analyzer. Return accurate JSON matching the schema based solely on facts in the transcript (note that Tamil conversations may be written in Tanglish). Use "Not discussed" if budget or timeline was not stated. Set status to "qualified" for score >= 75, "interested" for 45-74, and "not_qualified" below 45.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                intent: { type: Type.STRING },
                outcome: { type: Type.STRING },
                summary: { type: Type.STRING },
                score: { type: Type.INTEGER },
                status: { type: Type.STRING },
                budget: { type: Type.STRING },
                timeline: { type: Type.STRING },
                requirement: { type: Type.STRING },
                location: { type: Type.STRING },
                capturedDetails: { type: Type.STRING },
              },
              required: [
                'intent',
                'outcome',
                'summary',
                'score',
                'status',
                'budget',
                'timeline',
                'requirement',
                'location',
                'capturedDetails',
              ],
            },
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        })
      );

      const rawJson = response.text?.trim() || '{}';
      const parsed = parseJsonSafely(rawJson);
      const rawScore = Number(parsed.score);
      const score = Number.isFinite(rawScore)
        ? Math.max(0, Math.min(100, Math.round(rawScore)))
        : 60;
      const rawStatus = String(parsed.status || '');
      const status =
        rawStatus === 'qualified' || rawStatus === 'interested' || rawStatus === 'not_qualified'
          ? rawStatus
          : score >= 75
            ? 'qualified'
            : score >= 45
              ? 'interested'
              : 'not_qualified';

      res.json({
        qualification: {
          intent: String(parsed.intent || 'Product Inquiry'),
          outcome: String(parsed.outcome || 'Follow-up Logged'),
          summary: String(parsed.summary || 'Conversation analyzed by GrowNest AI.'),
          score,
          status,
          budget: String(parsed.budget || 'Not discussed'),
          timeline: String(parsed.timeline || 'Not discussed'),
          requirement: String(parsed.requirement || 'Voice agent workflow'),
          location: String(parsed.location || body.city || 'India'),
          capturedDetails: String(parsed.capturedDetails || 'Requirements captured in live session'),
        },
      });
    } catch (err) {
      const details = extractErrorDetails(err);
      res.status(details.status).json({ error: details.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const viteMod = await import('vite');
    const vite = await viteMod.createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GrowNest AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GrowNest AI server:', err);
  process.exit(1);
});
