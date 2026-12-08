import {
  extractReadableError,
  handleVoiceTurn,
  readJsonBody,
  sendJson,
  type ServerlessRequest,
  type ServerlessResponse,
  type VoiceTurnBody,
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
    const body = await readJsonBody<VoiceTurnBody>(req);
    const result = await handleVoiceTurn(body);
    sendJson(res, result.status, result.body);
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    sendJson(res, status, { error: message });
  }
}
