import User from '../models/User';
import ApiKey from '../models/ApiKey';
import { Op } from 'sequelize';

export class AdminService {
  // Get all users with pagination and filtering
  static async getAllUsers(options: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    isActive?: boolean;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
  } = {}): Promise<{
    users: any[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const {
      page = 1,
      limit = 20,
      search = '',
      role = '',
      isActive,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = options;

    const offset = (page - 1) * limit;

    const where: any = {};
    
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }
    
    if (role) {
      where.role = role;
    }
    
    if (isActive !== undefined) {
      where.is_active = isActive;
    }

    // Get total count and users
    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { 
        exclude: ['password'],
        include: [
          [
            User.sequelize!.literal('(SELECT COUNT(*) FROM api_keys WHERE api_keys.user_id = users.id)'),
            'api_keys_count'
          ],
          [
            User.sequelize!.literal('(SELECT COUNT(*) FROM api_keys WHERE api_keys.user_id = users.id AND api_keys.is_active = true)'),
            'active_api_keys_count'
          ]
        ]
      },
      limit,
      offset,
      order: [[sortBy, sortOrder]],
      include: [{
        model: ApiKey,
        as: 'api_keys',
        attributes: ['id', 'name', 'is_active', 'expires_at'],
        limit: 10, 
        order: [['created_at', 'DESC']]
      }]
    });

    // Process users
    const processedUsers = rows.map(user => {
      const userData = user.toJSON() as any;
      const now = new Date();
      
      // Add statistics
      userData.statistics = {
        total_api_keys: userData.api_keys_count || 0,
        active_api_keys: userData.active_api_keys_count || 0,
        api_keys: userData.api_keys || []
      };

      delete userData.api_keys_count;
      delete userData.active_api_keys_count;

      return userData;
    });

    return {
      users: processedUsers,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  // Get user by ID with detailed information
  static async getUserById(userId: string): Promise<any> {
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password'] },
      include: [{
        model: ApiKey,
        as: 'api_keys',
        order: [['created_at', 'DESC']]
      }]
    });

    if (!user) return null;

    const userData = user.toJSON() as any;
    
    const now = new Date();
    userData.api_key_statistics = {
      total: userData.api_keys.length,
      active: userData.api_keys.filter((k: any) => k.is_active).length,
      expired: userData.api_keys.filter((k: any) => new Date(k.expires_at) < now).length,
      about_to_expire: userData.api_keys.filter((k: any) => {
        const expiresAt = new Date(k.expires_at);
        const timeDiff = expiresAt.getTime() - now.getTime();
        return k.is_active && timeDiff > 0 && timeDiff < (7 * 24 * 60 * 60 * 1000); // 7 days
      }).length
    };

    // Calculate user activity
    userData.activity = {
      last_login: userData.last_login_at,
      account_age_days: Math.floor((new Date().getTime() - new Date(userData.created_at).getTime()) / (1000 * 60 * 60 * 24)),
      api_keys_created: userData.api_keys.length
    };

    return userData;
  }

  // Update user status
  static async updateUserStatus(
    userId: string, 
    updates: { is_active?: boolean; role?: string }
  ): Promise<{ success: boolean; user?: any; message?: string }> {
    const user = await User.findByPk(userId);
    
    if (!user) {
      return { success: false, message: 'User not found' };
    }
    if (user.role === 'admin' && updates.is_active === false) {
      return { success: false, message: 'Cannot deactivate your own admin account' };
    }

    // Validate role
    if (updates.role && !['user', 'admin'].includes(updates.role)) {
      return { success: false, message: 'Invalid role. Must be "user" or "admin"' };
    }

    await user.update(updates);

    const updatedUser = user.toJSON() as any;
    delete updatedUser.password;

    return { 
      success: true, 
      user: updatedUser,
      message: 'User updated successfully' 
    };
  }

  // Get all API keys with filtering
  static async getAllApiKeys(options: {
    page?: number;
    limit?: number;
    userId?: string;
    isActive?: boolean;
    search?: string;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
  } = {}): Promise<{
    apiKeys: any[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const {
      page = 1,
      limit = 20,
      userId = '',
      isActive,
      search = '',
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = options;

    const offset = (page - 1) * limit;

    // Build where clause
    const where: any = {};
    
    if (userId) {
      where.user_id = userId;
    }
    
    if (isActive !== undefined) {
      where.is_active = isActive;
    }
    
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { key: { [Op.iLike]: `%${search}%` } }
      ];
    }

    // Get API keys with user information
    const { count, rows } = await ApiKey.findAndCountAll({
      where,
      limit,
      offset,
      order: [[sortBy, sortOrder]],
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'email', 'name', 'role']
      }]
    });

    const now = new Date();
    const processedKeys = rows.map(key => {
      const keyData = key.toJSON() as any;
      const expiresAt = new Date(keyData.expires_at);
      
      return {
        ...keyData,
        key: keyData.key.substring(0, 8) + '...', // Mask for security
        is_expired: now > expiresAt,
        days_remaining: now > expiresAt ? 0 : Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))),
        user: keyData.user ? {
          id: keyData.user.id,
          email: keyData.user.email,
          name: keyData.user.name,
          role: keyData.user.role
        } : null
      };
    });

    return {
      apiKeys: processedKeys,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  // Get API key by ID
  static async getApiKeyById(apiKeyId: string): Promise<any> {
    const apiKey = await ApiKey.findByPk(apiKeyId, {
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'email', 'name', 'role', 'created_at']
      }]
    });

    if (!apiKey) return null;

    const keyData = apiKey.toJSON() as any;
    const now = new Date();
    const expiresAt = new Date(keyData.expires_at);
    
    return {
      ...keyData,
      key: keyData.key, // Show full key for admin
      is_expired: now > expiresAt,
      days_remaining: now > expiresAt ? 0 : Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))),
      user: keyData.user
    };
  }

  // Update API key (admin can update any key)
  static async updateApiKey(
    apiKeyId: string,
    updates: { 
      name?: string; 
      permissions?: string; 
      is_active?: boolean;
      expires_at?: Date;
    }
  ): Promise<{ success: boolean; message?: string; apiKey?: any }> {
    const apiKey = await ApiKey.findByPk(apiKeyId);
    
    if (!apiKey) {
      return { success: false, message: 'API key not found' };
    }

    await apiKey.update(updates);

    const updatedKey = apiKey.toJSON() as any;
    return { 
      success: true, 
      message: 'API key updated successfully',
      apiKey: updatedKey
    };
  }

  // Delete API key (admin can delete any key)
  static async deleteApiKey(apiKeyId: string): Promise<{ success: boolean; message?: string }> {
    const apiKey = await ApiKey.findByPk(apiKeyId);
    
    if (!apiKey) {
      return { success: false, message: 'API key not found' };
    }

    await apiKey.destroy();
    return { success: true, message: 'API key deleted successfully' };
  }

  // Get system statistics
  static async getSystemStats(): Promise<any> {
    const [
      totalUsers,
      activeUsers,
      totalAdmins,
      totalApiKeys,
      activeApiKeys,
      expiredApiKeys
    ] = await Promise.all([
      User.count(),
      User.count({ where: { is_active: true } }),
      User.count({ where: { role: 'admin', is_active: true } }),
      ApiKey.count(),
      ApiKey.count({ where: { is_active: true } }),
      ApiKey.count({
        where: {
          is_active: true,
          expires_at: { [Op.lt]: new Date() }
        }
      })
    ]);

    // Get recent activity
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      recentUsers,
      recentApiKeys,
      activeSessions
    ] = await Promise.all([
      User.count({ where: { created_at: { [Op.gte]: thirtyDaysAgo } } }),
      ApiKey.count({ where: { created_at: { [Op.gte]: thirtyDaysAgo } } }),
      User.count({ where: { last_login_at: { [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }) // Last 24 hours
    ]);

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        inactive: totalUsers - activeUsers,
        admins: totalAdmins,
        recent_30_days: recentUsers
      },
      api_keys: {
        total: totalApiKeys,
        active: activeApiKeys,
        inactive: totalApiKeys - activeApiKeys,
        expired: expiredApiKeys,
        recent_30_days: recentApiKeys
      },
      activity: {
        active_sessions_last_24h: activeSessions,
        current_time: new Date().toISOString(),
        uptime: process.uptime()
      },
      system: {
        node_version: process.version,
        environment: process.env.NODE_ENV || 'development',
        database: 'PostgreSQL'
      }
    };
  }

  // Search across users and API keys
  static async globalSearch(searchTerm: string): Promise<{
    users: any[];
    api_keys: any[];
    total_results: number;
  }> {
    const [users, apiKeys] = await Promise.all([
      User.findAll({
        where: {
          [Op.or]: [
            { name: { [Op.iLike]: `%${searchTerm}%` } },
            { email: { [Op.iLike]: `%${searchTerm}%` } }
          ]
        },
        attributes: ['id', 'name', 'email', 'role', 'is_active', 'created_at'],
        limit: 10
      }),
      ApiKey.findAll({
        where: {
          [Op.or]: [
            { name: { [Op.iLike]: `%${searchTerm}%` } },
            { key: { [Op.iLike]: `%${searchTerm}%` } }
          ]
        },
        include: [{
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email']
        }],
        limit: 10
      })
    ]);

    const now = new Date();
    const processedApiKeys = apiKeys.map(key => {
      const keyData = key.toJSON() as any;
      const expiresAt = new Date(keyData.expires_at);
      
      return {
        ...keyData,
        key: keyData.key.substring(0, 8) + '...',
        is_expired: now > expiresAt,
        user: keyData.user
      };
    });

    return {
      users: users.map(user => user.toJSON()),
      api_keys: processedApiKeys,
      total_results: users.length + apiKeys.length
    };
  }
}