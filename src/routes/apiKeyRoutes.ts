import { Router } from 'express';
import { ApiKeyController } from '../controllers/apiKeyController';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/admin';
import { validateRequestBody, validateRequestParams } from '../middleware/validation';

const router = Router();

// All API key routes require authentication
router.use(authenticate);

/**
 * @swagger
 * /keys/create:
 *   post:
 *     summary: Create a new API key
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               permissions:
 *                 type: string
 *                 default: "read"
 *     responses:
 *       201:
 *         description: API key created successfully
 */
router.post('/create', 
  validateRequestBody(['name']),
  ApiKeyController.createApiKey
);

/**
 * @swagger
 * /keys:
 *   get:
 *     summary: List user's API keys with filtering
 *     tags: [API Keys]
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
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Items per page
 *     responses:
 *       200:
 *         description: List of API keys retrieved
 */
router.get('/', ApiKeyController.listApiKeys);

/**
 * @swagger
 * /keys/{apiKeyId}:
 *   get:
 *     summary: Get single API key details
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: apiKeyId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: API key details retrieved
 */
router.get('/:apiKeyId', 
  validateRequestParams(['apiKeyId']),
  ApiKeyController.getApiKey
);

/**
 * @swagger
 * /keys/{apiKeyId}/revoke:
 *   delete:
 *     summary: Revoke an API key
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: apiKeyId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: API key revoked successfully
 */
router.delete('/:apiKeyId/revoke', 
  validateRequestParams(['apiKeyId']),
  ApiKeyController.revokeApiKey
);

/**
 * @swagger
 * /keys/{apiKeyId}/reactivate:
 *   patch:
 *     summary: Reactivate an API key
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: apiKeyId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: API key reactivated successfully
 */
router.patch('/:apiKeyId/reactivate', 
  validateRequestParams(['apiKeyId']),
  ApiKeyController.reactivateApiKey
);

/**
 * @swagger
 * /keys/stats:
 *   get:
 *     summary: Get API key statistics
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: API key statistics retrieved
 */
router.get('/stats', ApiKeyController.getApiKeyStats);

/**
 * @swagger
 * /keys/validate:
 *   post:
 *     summary: Validate an API key
 *     tags: [API Keys]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - apiKey
 *             properties:
 *               apiKey:
 *                 type: string
 *     responses:
 *       200:
 *         description: Validation result
 */
router.post('/validate', 
  validateRequestBody(['apiKey']),
  ApiKeyController.validateKey
);

/**
 * @swagger
 * /keys/test:
 *   get:
 *     summary: Test API key authentication
 *     tags: [API Keys]
 *     security:
 *       - apiKeyAuth: []
 *     responses:
 *       200:
 *         description: API key authentication test successful
 */
router.get('/test', ApiKeyController.testApiKey);

export default router;