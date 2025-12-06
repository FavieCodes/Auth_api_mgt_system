import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Error:', err);
  
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  
  // Format error response
  const errorResponse: any = {
    error: message,
    path: req.path,
    timestamp: new Date().toISOString()
  };
  
  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
  }
  
  // Handle specific error types
  if (err.name === 'ValidationError') {
    errorResponse.details = err.details;
  }
  
  res.status(status).json(errorResponse);
};