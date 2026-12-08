import {
  extractReadableError,
  handleConverse,
  readJsonBody,
  sendJson,
  type ConverseBody,
  type ServerlessRequest,
  type ServerlessResponse,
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
    const body = await readJsonBody<ConverseBody>(req);
    const result = await handleConverse(body);
    sendJson(res, result.status, result.body);
  } catch (err: unknown) {
    const { status, message } = extractReadableError(err);
    sendJson(res, status, { error: message });
  }
}
