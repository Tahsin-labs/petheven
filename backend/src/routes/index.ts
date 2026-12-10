import { Router, Request, Response } from 'express';
import { sendResponse } from '../utils/sendResponse.js';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  return sendResponse(res, 200, {
    message: 'PetHaven API is healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
