import { Request, Response, NextFunction } from 'express';

export const rateLimit = (maxRequests: number = 100, windowMs: number = 15 * 60 * 1000) => {
  const requests = new Map<string, { count: number; resetTime: number }>();
  
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const now = Date.now();
      
      if (!requests.has(ip)) {
        requests.set(ip, { count: 1, resetTime: now + windowMs });
      } else {
        const record = requests.get(ip)!;
        
        if (now > record.resetTime) {
          // Reset window
          record.count = 1;
          record.resetTime = now + windowMs;
        } else if (record.count >= maxRequests) {
          res.status(429).json({ 
            error: 'Too many requests',
            message: `Rate limit exceeded. Please try again in ${Math.ceil((record.resetTime - now) / 1000)} seconds.`
          });
          return;
        } else {
          record.count++;
        }
      }
      
      // Add rate limit headers
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', (maxRequests - (requests.get(ip)?.count || 0)).toString());
      res.setHeader('X-RateLimit-Reset', Math.ceil((requests.get(ip)?.resetTime || now) / 1000).toString());
      
      next();
    } catch (error) {
      console.error('Rate limit error:', error);
      next(); // Don't block requests if rate limiting fails
    }
  };
};