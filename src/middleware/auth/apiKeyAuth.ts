import { Request, Response, NextFunction } from 'express';
import User from '../../models/User';
import ApiKey from '../../models/ApiKey';

export const authenticateApiKey = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const apiKeyHeader = req.headers['x-api-key'] as string || req.headers['api-key'] as string;
    
    if (!apiKeyHeader) {
      res.status(401).json({ error: 'No API key provided' });
      return;
    }

    const apiKey = await ApiKey.findOne({
      where: {
        key: apiKeyHeader,
        is_active: true,
      }
    });

    if (!apiKey) {
      res.status(401).json({ error: 'Invalid API key' });
      return;
    }

    // Check if expired using direct date comparison
    const now = new Date();
    const expiresAt = new Date(apiKey.expires_at);
    if (now > expiresAt) {
      res.status(401).json({ error: 'API key expired' });
      return;
    }

    // Get user
    const user = await User.findByPk(apiKey.user_id);
    if (!user || !user.is_active) {
      res.status(401).json({ error: 'User not found or inactive' });
      return;
    }

    // Update API key usage
    await ApiKey.update(
      {
        last_used_at: new Date(),
        usage_count: (apiKey.usage_count || 0) + 1,
        updated_at: new Date()
      },
      {
        where: { id: apiKey.id }
      }
    );

    // Use type assertion
    (req as any).user = user;
    (req as any).apiKey = apiKey;
    (req as any).authType = 'apiKey';
    
    next();
  } catch (error) {
    console.error('API key authentication error:', error);
    res.status(500).json({ error: 'API key authentication failed' });
  }
};