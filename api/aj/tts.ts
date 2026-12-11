import {
  extractReadableError,
  handleTextToSpeech,
  readJsonBody,
  sendJson,
  type ServerlessRequest,
  type ServerlessResponse,
  type TtsBody,
} from '../_lib/ajService.ts';

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  try {
    const body = await readJsonBody<TtsBody>(req);
    const result = await handleTextToSpeech(body);
    if (result.status !== 200 || !result.audioBuffer) {
      sendJson(res, result.status, { error: result.error || 'Voice synthesis failed.' });
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', result.contentType || 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    res.end(result.audioBuffer);
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    sendJson(res, status, { error: message });
  }
}
