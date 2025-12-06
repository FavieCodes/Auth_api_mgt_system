import ApiKey from '../models/ApiKey';
import User from '../models/User';

export class ApiKeyService {
  // Create API key
  static async createApiKey(
    userId: string,
    name: string,
    permissions: string = 'read'
  ): Promise<any> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + parseInt(process.env.API_KEY_EXPIRES_DAYS || '30'));

    const apiKey = await ApiKey.create({
      user_id: userId,
      name,
      permissions,
      expires_at: expiresAt,
    });

    return apiKey.toJSON();
  }

  // Revoke API key
  static async revokeApiKey(apiKeyId: string, userId: string): Promise<boolean> {
    const [affectedCount] = await ApiKey.update(
      { is_active: false },
      {
        where: {
          id: apiKeyId,
          user_id: userId,
        },
      }
    );

    return affectedCount > 0;
  }

  // Get user's API keys with filtering options
  static async getUserApiKeys(
    userId: string,
    options: {
      includeInactive?: boolean;
      includeExpired?: boolean;
      search?: string;
      sortBy?: 'created_at' | 'name' | 'expires_at' | 'last_used_at';
      sortOrder?: 'ASC' | 'DESC';
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{
    apiKeys: any[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const {
      includeInactive = false,
      includeExpired = false,
      search = '',
      sortBy = 'created_at',
      sortOrder = 'DESC',
      page = 1,
      limit = 20
    } = options;

    // Build where clause
    const whereClause: any = { user_id: userId };
    
    if (!includeInactive) {
      whereClause.is_active = true;
    }

    // Calculate offset
    const offset = (page - 1) * limit;

    // Get total count for pagination
    const totalResult = await ApiKey.count({ where: whereClause });
    
    // Get paginated results
    const apiKeys = await ApiKey.findAll({
      where: whereClause,
      order: [[sortBy, sortOrder]],
      limit,
      offset,
    });

    const processedApiKeys = apiKeys.map(key => {
      const keyData = key.toJSON() as any;
      const now = new Date();
      const expiresAt = new Date(keyData.expires_at);
      const isExpired = now > expiresAt;
      
      // Filter out expired keys if not included
      if (!includeExpired && isExpired) {
        return null;
      }

      return {
        id: keyData.id,
        name: keyData.name,
        key: keyData.key.substring(0, 8) + '...', // Mask full key
        expires_at: keyData.expires_at,
        is_active: keyData.is_active,
        last_used_at: keyData.last_used_at,
        usage_count: keyData.usage_count,
        permissions: keyData.permissions,
        created_at: keyData.created_at,
        is_expired: isExpired,
        days_remaining: isExpired ? 0 : Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      };
    }).filter(Boolean); // Remove null entries

    return {
      apiKeys: processedApiKeys,
      pagination: {
        total: totalResult,
        page,
        limit,
        totalPages: Math.ceil(totalResult / limit)
      }
    };
  }

  // Validate API key
  static async validateApiKey(apiKey: string): Promise<boolean> {
    const key = await ApiKey.findOne({
      where: {
        key: apiKey,
        is_active: true,
      },
    });

    if (!key) return false;
    
    // Check if expired
    const now = new Date();
    const expiresAt = new Date(key.expires_at);
    if (now > expiresAt) {
      return false;
    }

    return true;
  }

  // Get API key details
  static async getApiKeyDetails(apiKey: string): Promise<any> {
    const key = await ApiKey.findOne({
      where: { key: apiKey }
    });

    if (!key) return null;
    
    const user = await User.findByPk(key.user_id);
    const keyData = key.toJSON() as any;
    
    if (user) {
      const userData = user.toJSON() as any;
      const { password: _, ...userWithoutPassword } = userData;
      keyData.user = userWithoutPassword;
    }
    
    return keyData;
  }

  // Get API key by ID
  static async getApiKeyById(apiKeyId: string, userId?: string): Promise<any> {
    const where: any = { id: apiKeyId };
    if (userId) {
      where.user_id = userId;
    }

    const apiKey = await ApiKey.findOne({ where });
    if (!apiKey) return null;

    const keyData = apiKey.toJSON() as any;
    const now = new Date();
    const expiresAt = new Date(keyData.expires_at);
    
    return {
      ...keyData,
      key: keyData.key, // Return full key only when requested by ID
      is_expired: now > expiresAt,
      days_remaining: now > expiresAt ? 0 : Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    };
  }

  // Update API key
  static async updateApiKey(
    apiKeyId: string,
    userId: string,
    updates: { name?: string; permissions?: string; is_active?: boolean }
  ): Promise<boolean> {
    const [affectedCount] = await ApiKey.update(
      updates,
      {
        where: {
          id: apiKeyId,
          user_id: userId,
        },
      }
    );

    return affectedCount > 0;
  }

  // Reactivate API key
  static async reactivateApiKey(apiKeyId: string, userId: string): Promise<boolean> {
    const [affectedCount] = await ApiKey.update(
      { is_active: true },
      {
        where: {
          id: apiKeyId,
          user_id: userId,
        },
      }
    );

    return affectedCount > 0;
  }

  // Get API key statistics
  static async getApiKeyStats(userId: string): Promise<any> {
    const allKeys = await ApiKey.findAll({
      where: { user_id: userId }
    });

    const now = new Date();
    
    const stats = {
      total: allKeys.length,
      active: 0,
      inactive: 0,
      expired: 0,
      about_to_expire: 0, // Expires in next 7 days
      never_used: 0
    };

    allKeys.forEach(key => {
      const keyData = key.toJSON() as any;
      const expiresAt = new Date(keyData.expires_at);
      const isExpired = now > expiresAt;
      const isAboutToExpire = !isExpired && (expiresAt.getTime() - now.getTime()) < (7 * 24 * 60 * 60 * 1000);
      
      if (!keyData.is_active) {
        stats.inactive++;
      } else if (isExpired) {
        stats.expired++;
      } else {
        stats.active++;
      }
      
      if (isAboutToExpire) {
        stats.about_to_expire++;
      }
      
      if (!keyData.last_used_at) {
        stats.never_used++;
      }
    });

    return stats;
  }
}