import { Request, Response, NextFunction } from 'express';

export const requirePermission = (permission: string) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authType = (req as any).authType;
      const user = (req as any).user;
      const apiKey = (req as any).apiKey;
      
      if (authType === 'jwt') {
        // For JWT users, check role
        if (user.role === 'admin') {
          next();
          return;
        }
        
        if (user.role === 'user' && permission === 'read') {
          next();
          return;
        }
        
        res.status(403).json({ error: 'Insufficient permissions' });
      } else if (authType === 'apiKey' && apiKey) {
        // Check API key permissions
        const permissions = apiKey.permissions ? apiKey.permissions.split(',').map((p: string) => p.trim()) : [];
        
        if (permissions.includes(permission) || permissions.includes('*')) {
          next();
        } else {
          res.status(403).json({ error: 'Insufficient API key permissions' });
        }
      } else {
        res.status(403).json({ error: 'Access denied' });
      }
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ error: 'Permission check failed' });
    }
  };
};