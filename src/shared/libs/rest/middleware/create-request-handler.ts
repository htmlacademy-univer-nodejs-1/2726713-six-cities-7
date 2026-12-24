import { NextFunction, Request, RequestHandler, Response } from 'express';
import asyncHandler from 'express-async-handler';
import { Middleware } from './middleware.interface.js';

export function createRequestHandler(middleware: Middleware): RequestHandler {
  return asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    await middleware.execute(req, res);
    next();
  });
}
