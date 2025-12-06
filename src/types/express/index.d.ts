import { User, ApiKey } from '../../models';

declare global {
  namespace Express {
    interface Request {
      user?: User;
      apiKey?: ApiKey;
      authType?: 'jwt' | 'apiKey';
    }
  }
}