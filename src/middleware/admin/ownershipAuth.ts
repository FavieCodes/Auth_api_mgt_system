import { Request, Response, NextFunction } from 'express';

export const requireOwnership = (paramName: string = 'userId') => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as any).user;
      
      if (!user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const targetUserId = req.params[paramName] || req.body.userId;
      
      // Admins can access any user's data
      if (user.role === 'admin') {
        next();
        return;
      }

      // Regular users can only access their own data
      if (user.id !== targetUserId) {
        res.status(403).json({ error: 'Access denied - you can only access your own data' });
        return;
      }

      next();
    } catch (error) {
      console.error('Ownership check error:', error);
      res.status(500).json({ error: 'Ownership check failed' });
    }
  };
};