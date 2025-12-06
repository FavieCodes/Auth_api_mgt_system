import { Request, Response, NextFunction } from 'express';

export const validateRequestParams = (requiredParams: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const missingParams: string[] = [];
    
    requiredParams.forEach(param => {
      if (!req.params[param] || req.params[param].toString().trim() === '') {
        missingParams.push(param);
      }
    });
    
    if (missingParams.length > 0) {
      res.status(400).json({
        error: 'Missing required parameters',
        missingParams,
        message: `Please provide: ${missingParams.join(', ')}`
      });
      return;
    }
    
    next();
  };
};