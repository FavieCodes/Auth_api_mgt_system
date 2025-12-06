import { Request, Response } from 'express';
import { ApiKeyService } from '../services/apiKeyService';

// Define custom request type
interface AuthRequest extends Request {
  user?: any;
  apiKey?: any;
  authType?: 'jwt' | 'apiKey';
}

export class ApiKeyController {
  // Create API key
  static async createApiKey(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const userId = req.user.id;
      const { name, permissions } = req.body;

      if (!name) {
        res.status(400).json({ error: 'API key name is required' });
        return;
      }

      const apiKey = await ApiKeyService.createApiKey(userId, name, permissions);

      res.status(201).json({
        message: 'API key created successfully',
        apiKey: {
          id: apiKey.id,
          name: apiKey.name,
          key: apiKey.key,
          expires_at: apiKey.expires_at,
          permissions: apiKey.permissions,
          created_at: apiKey.created_at
        },
        warning: 'Save this key now. It will not be shown again in full.'
      });
    } catch (error) {
      console.error('Create API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // List user's API keys with filtering
  static async listApiKeys(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const userId = req.user.id;
      const {
        includeInactive = 'false',
        includeExpired = 'false',
        search = '',
        sortBy = 'created_at',
        sortOrder = 'DESC',
        page = '1',
        limit = '20'
      } = req.query;

      const result = await ApiKeyService.getUserApiKeys(userId, {
        includeInactive: includeInactive === 'true',
        includeExpired: includeExpired === 'true',
        search: search as string,
        sortBy: sortBy as any,
        sortOrder: sortOrder as any,
        page: parseInt(page as string),
        limit: parseInt(limit as string)
      });

      res.status(200).json({
        apiKeys: result.apiKeys,
        pagination: result.pagination,
        filters: {
          includeInactive: includeInactive === 'true',
          includeExpired: includeExpired === 'true',
          search,
          sortBy,
          sortOrder
        }
      });
    } catch (error) {
      console.error('List API keys error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Get single API key by ID
  static async getApiKey(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const userId = req.user.id;
      const { apiKeyId } = req.params;

      const apiKey = await ApiKeyService.getApiKeyById(apiKeyId, userId);

      if (!apiKey) {
        res.status(404).json({ error: 'API key not found' });
        return;
      }

      // Mask key for non-admin users
      if (req.user.role !== 'admin') {
        apiKey.key = apiKey.key.substring(0, 8) + '...';
      }

      res.status(200).json({ apiKey });
    } catch (error) {
      console.error('Get API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Revoke API key
  static async revokeApiKey(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const userId = req.user.id;
      const { apiKeyId } = req.params;

      const revoked = await ApiKeyService.revokeApiKey(apiKeyId, userId);

      if (!revoked) {
        res.status(404).json({ error: 'API key not found' });
        return;
      }

      res.status(200).json({ message: 'API key revoked successfully' });
    } catch (error) {
      console.error('Revoke API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Reactivate API key
  static async reactivateApiKey(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const userId = req.user.id;
      const { apiKeyId } = req.params;

      const reactivated = await ApiKeyService.reactivateApiKey(apiKeyId, userId);

      if (!reactivated) {
        res.status(404).json({ error: 'API key not found' });
        return;
      }

      res.status(200).json({ message: 'API key reactivated successfully' });
    } catch (error) {
      console.error('Reactivate API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Validate API key
  static async validateKey(req: Request, res: Response): Promise<void> {
    try {
      const { apiKey } = req.body;
      
      if (!apiKey) {
        res.status(400).json({ error: 'API key is required' });
        return;
      }

      const isValid = await ApiKeyService.validateApiKey(apiKey);
      
      if (!isValid) {
        res.status(401).json({ valid: false, message: 'Invalid or expired API key' });
        return;
      }

      const keyDetails = await ApiKeyService.getApiKeyDetails(apiKey);
      
      res.status(200).json({
        valid: true,
        message: 'API key is valid',
        details: {
          id: keyDetails.id,
          name: keyDetails.name,
          user: keyDetails.user,
          expires_at: keyDetails.expires_at,
          permissions: keyDetails.permissions
        }
      });
    } catch (error) {
      console.error('Validate API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Get API key statistics
  static async getApiKeyStats(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const userId = req.user.id;
      
      const stats = await ApiKeyService.getApiKeyStats(userId);
      
      res.status(200).json({
        stats,
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email
        }
      });
    } catch (error) {
      console.error('Get API key stats error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Test API key authentication
  static async testApiKey(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      res.status(200).json({
        message: 'API key authentication successful',
        authType: req.authType,
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email
        },
        apiKey: req.apiKey ? {
          id: req.apiKey.id,
          name: req.apiKey.name,
          permissions: req.apiKey.permissions,
          is_active: req.apiKey.is_active,
          expires_at: req.apiKey.expires_at
        } : null
      });
    } catch (error) {
      console.error('Test API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}