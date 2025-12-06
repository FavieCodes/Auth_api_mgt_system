import jwt from 'jsonwebtoken';
import User from '../models/User';
import ApiKey from '../models/ApiKey';

export class AuthService {
  static generateToken(userId: string): string {
    const secret = process.env.JWT_SECRET as string;
    const expiresIn = process.env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] || '24h';
    
    return jwt.sign(
      { userId },
      secret,
      { expiresIn }
    );
  }

  // Register new user
  static async register(
    name: string,
    email: string,
    password: string,
    role?: string
  ): Promise<{ user: any; token: string }> {
    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      throw new Error('User already exists');
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user'
    });

    // Generate token
    const token = this.generateToken(user.id);

    // Update last login
    await user.updateLastLogin();

    const userResponse = user.toJSON() as any;
    const { password: _, ...userWithoutPassword } = userResponse;

    return { user: userWithoutPassword, token };
  }

  // Login user
  static async login(email: string, password: string): Promise<{ user: any; token: string }> {
    const user = await User.findOne({ where: { email } });
    
    if (!user) {
      throw new Error('Invalid credentials');
    }

    if (!user.is_active) {
      throw new Error('Account is deactivated');
    }

    // Check password
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    // Generate token
    const token = this.generateToken(user.id);

    await user.updateLastLogin();

    const userResponse = user.toJSON() as any;
    const { password: _, ...userWithoutPassword } = userResponse;

    return { user: userWithoutPassword, token };
  }

  // Change user password
  static async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<boolean> {
    const user = await User.findByPk(userId);
    if (!user) return false;

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) return false;

    await user.update({ password: newPassword });
    return true;
  }

  // Get user by ID with API keys
  static async getUserWithApiKeys(userId: string, includeInactive: boolean = false): Promise<any> {
    const user = await User.findByPk(userId);
    if (!user) return null;

    // Build where clause for API keys
    const whereClause: any = { user_id: userId };
    if (!includeInactive) {
      whereClause.is_active = true;
    }

    // Get user's API keys
    const apiKeys = await ApiKey.findAll({
      where: whereClause,
      order: [['created_at', 'DESC']],
    });

    const userResponse = user.toJSON() as any;
    const { password: _, ...userWithoutPassword } = userResponse;

    // Process API keys
    const processedApiKeys = apiKeys.map(key => {
      const keyData = key.toJSON() as any;
      const now = new Date();
      const expiresAt = new Date(keyData.expires_at);
      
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
        is_expired: now > expiresAt,
        days_remaining: Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      };
    });

    return {
      ...userWithoutPassword,
      api_keys: processedApiKeys,
      api_keys_count: {
        total: processedApiKeys.length,
        active: processedApiKeys.filter(k => k.is_active && !k.is_expired).length,
        expired: processedApiKeys.filter(k => k.is_expired).length,
        inactive: processedApiKeys.filter(k => !k.is_active).length
      }
    };
  }

  // Get user by ID without API keys (backward compatibility)
  static async getUserById(userId: string): Promise<any> {
    const user = await User.findByPk(userId);
    if (!user) return null;

    const userResponse = user.toJSON() as any;
    const { password: _, ...userWithoutPassword } = userResponse;
    return userWithoutPassword;
  }
}