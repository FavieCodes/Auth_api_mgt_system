import { authenticateJWT } from './jwtAuth';
import { authenticateApiKey } from './apiKeyAuth';
import { Request, Response, NextFunction } from 'express';

// Combined Authentication Middleware
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization as string;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    await authenticateJWT(req, res, next);
  } else if (req.headers['x-api-key'] || req.headers['api-key']) {
    await authenticateApiKey(req, res, next);
  } else {
    res.status(401).json({ error: 'No authentication method provided' });
  }
};

export { authenticateJWT, authenticateApiKey };