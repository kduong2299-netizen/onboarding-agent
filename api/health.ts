import {
  handleHealth,
  sendJson,
  type ServerlessRequest,
  type ServerlessResponse,
} from './_lib/ajService.ts';

export default function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }
  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const result = handleHealth();
  sendJson(res, result.status, result.body);
}
