import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import sequelize from './config/database';
import authRoutes from './routes/authRoutes';
import apiKeyRoutes from './routes/apiKeyRoutes';
import adminRoutes from './routes/adminRoutes';
import { setupSwagger } from './config/swagger';
import { requestLogger, errorHandler} from './middleware/utils';
import './models/associations';
import { securityHeaders } from './middleware/security/securityHeaders';

dotenv.config();
class App {
  public app: express.Application;

  constructor() {
    this.app = express();
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeSwagger();
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    this.app.use(requestLogger);
    this.app.use(securityHeaders);
    this.app.use(helmet());
    this.app.use(cors({
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key', 'api-key']
    }));
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    if (process.env.NODE_ENV === 'development') {
      this.app.use(morgan('dev'));
    }
  }

  private initializeRoutes(): void {
    this.app.use('/auth', authRoutes);
    this.app.use('/keys', apiKeyRoutes);
    this.app.use('/admin', adminRoutes);
    this.app.get('/health', (req, res) => {
      res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        service: 'Authentication API',
        version: '1.0.0'
      });
    });
    this.app.get('/', (req, res) => {
      res.status(200).json({
        message: 'Authentication & API Key System API',
        version: '1.0.0',
        documentation: '/api-docs',
        health: '/health',
        endpoints: {
          auth: '/auth',
          keys: '/keys',
          admin: '/admin',
          health: '/health'
        }
      });
    });
  }

  private initializeSwagger(): void {
    if (process.env.NODE_ENV === 'development') {
      setupSwagger(this.app);
    }
  }

  private initializeErrorHandling(): void {
    this.app.use((req, res) => {
      res.status(404).json({
        error: 'Not Found',
        message: `Cannot ${req.method} ${req.url}`,
        timestamp: new Date().toISOString()
      });
    });
    this.app.use(errorHandler);
  }

  public async start(port: number = 3000): Promise<void> {
    try {
      await sequelize.authenticate();
      console.log('✅ Database connection established successfully.');

      await sequelize.sync({ alter: true });
      await sequelize.sync({ alter: true });
      console.log('✅ Database synced successfully.');
      this.app.listen(port, () => {
        console.log(`🚀 Server is running on http://localhost:${port}`);
        console.log(`📚 API Documentation: http://localhost:${port}/api-docs`);
      });
    } catch (error) {
      console.error('❌ Unable to start server:', error);
      process.exit(1);
    }
  }
}
export default App;