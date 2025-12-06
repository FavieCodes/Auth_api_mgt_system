import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { validateRequestBody } from '../middleware/validation';

const router = Router();

/**
 * @swagger
 * /auth/signup:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 6
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 */
router.post('/signup', 
  validateRequestBody(['name', 'email', 'password']),
  AuthController.signup
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 */
router.post('/login', 
  validateRequestBody(['email', 'password']),
  AuthController.login
);

/**
 * @swagger
 * /auth/profile:
 *   get:
 *     summary: Get user profile with API keys
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: includeInactive
 *         schema:
 *           type: boolean
 *         description: Include inactive API keys
 *       - in: query
 *         name: includeExpired
 *         schema:
 *           type: boolean
 *         description: Include expired API keys
 *     responses:
 *       200:
 *         description: User profile with API keys retrieved
 */
router.get('/profile', 
  authenticate, 
  AuthController.getProfile
);

/**
 * @swagger
 * /auth/basic-profile:
 *   get:
 *     summary: Get basic user profile without API keys
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Basic user profile retrieved
 */
router.get('/basic-profile', 
  authenticate, 
  AuthController.getBasicProfile
);

export default router;