import { Router, Request, Response } from 'express';
import { getFormSchema } from '../services/formSchemaService';

/**
 * Form Schemas API Routes
 * Provides dynamic form configurations for frontend
 */

const router = Router();

/**
 * GET /api/form-schemas/:entityType
 * Retrieve form schema for a specific entity type
 */
router.get('/form-schemas/:entityType', async (req: Request, res: Response) => {
  try {
    const { entityType } = req.params;

    const schema = getFormSchema(entityType);

    if (!schema) {
      return res.status(404).json({
        success: false,
        error: 'Schema not found',
        message: `No form schema exists for entity type: ${entityType}`,
      });
    }

    return res.json({
      success: true,
      data: schema,
    });
  } catch (error) {
    console.error('Error fetching form schema:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch schema',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
