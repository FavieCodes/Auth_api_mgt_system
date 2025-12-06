import { Request, Response } from 'express';
import { AdminService } from '../services/adminService';

// Define custom request type
interface AuthRequest extends Request {
  user?: any;
  apiKey?: any;
  authType?: 'jwt' | 'apiKey';
}

export class AdminController {
  // Get all users with pagination and filtering
  static async getAllUsers(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const {
        page = '1',
        limit = '20',
        search = '',
        role = '',
        isActive,
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = req.query;

      const result = await AdminService.getAllUsers({
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        search: search as string,
        role: role as string,
        isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC'
      });

      res.status(200).json({
        users: result.users,
        pagination: result.pagination,
        filters: {
          search,
          role,
          isActive,
          sortBy,
          sortOrder
        }
      });
    } catch (error) {
      console.error('Get all users error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Get user by ID with detailed information
  static async getUserById(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const { userId } = req.params;

      const user = await AdminService.getUserById(userId);

      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.status(200).json({ user });
    } catch (error) {
      console.error('Get user by ID error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Update user status
  static async updateUserStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const { userId } = req.params;
      const { is_active, role } = req.body;

      const result = await AdminService.updateUserStatus(userId, { is_active, role });

      if (!result.success) {
        res.status(400).json({ error: result.message });
        return;
      }

      res.status(200).json({
        message: result.message,
        user: result.user
      });
    } catch (error) {
      console.error('Update user status error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Get all API keys with filtering
  static async getAllApiKeys(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const {
        page = '1',
        limit = '20',
        userId = '',
        isActive,
        search = '',
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = req.query;

      const result = await AdminService.getAllApiKeys({
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        userId: userId as string,
        isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
        search: search as string,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC'
      });

      res.status(200).json({
        apiKeys: result.apiKeys,
        pagination: result.pagination,
        filters: {
          userId,
          isActive,
          search,
          sortBy,
          sortOrder
        }
      });
    } catch (error) {
      console.error('Get all API keys error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Get API key by ID
  static async getApiKey(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const { apiKeyId } = req.params;

      const apiKey = await AdminService.getApiKeyById(apiKeyId);

      if (!apiKey) {
        res.status(404).json({ error: 'API key not found' });
        return;
      }

      res.status(200).json({ apiKey });
    } catch (error) {
      console.error('Get API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Update API key
  static async updateApiKey(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const { apiKeyId } = req.params;
      const { name, permissions, is_active, expires_at } = req.body;

      // Validate expires_at if provided
      if (expires_at) {
        const expiresDate = new Date(expires_at);
        if (isNaN(expiresDate.getTime())) {
          res.status(400).json({ error: 'Invalid expiration date' });
          return;
        }
      }

      const result = await AdminService.updateApiKey(apiKeyId, {
        name,
        permissions,
        is_active,
        expires_at: expires_at ? new Date(expires_at) : undefined
      });

      if (!result.success) {
        res.status(400).json({ error: result.message });
        return;
      }

      res.status(200).json({
        message: result.message,
        apiKey: result.apiKey
      });
    } catch (error) {
      console.error('Update API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Delete API key
  static async deleteApiKey(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const { apiKeyId } = req.params;

      const result = await AdminService.deleteApiKey(apiKeyId);

      if (!result.success) {
        res.status(400).json({ error: result.message });
        return;
      }

      res.status(200).json({ message: result.message });
    } catch (error) {
      console.error('Delete API key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Get system statistics
  static async getSystemStats(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const stats = await AdminService.getSystemStats();
      res.status(200).json({ stats });
    } catch (error) {
      console.error('Get system stats error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Global search
  static async globalSearch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const { q } = req.query;

      if (!q || typeof q !== 'string' || q.trim().length < 2) {
        res.status(400).json({ 
          error: 'Search term must be at least 2 characters long' 
        });
        return;
      }

      const result = await AdminService.globalSearch(q.trim());
      res.status(200).json(result);
    } catch (error) {
      console.error('Global search error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // Get dashboard overview
  static async getDashboard(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const [stats, recentUsers, recentApiKeys] = await Promise.all([
        AdminService.getSystemStats(),
        AdminService.getAllUsers({ limit: 5, sortBy: 'created_at', sortOrder: 'DESC' }),
        AdminService.getAllApiKeys({ limit: 5, sortBy: 'created_at', sortOrder: 'DESC' })
      ]);

      res.status(200).json({
        stats,
        recent: {
          users: recentUsers.users,
          api_keys: recentApiKeys.apiKeys
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Get dashboard error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}