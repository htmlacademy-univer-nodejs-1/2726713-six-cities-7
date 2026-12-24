import { NextFunction, Request, Response } from 'express';

export interface ExceptionFilter {
  handle(error: Error, req: Request, res: Response, next: NextFunction): Promise<void>;
}
