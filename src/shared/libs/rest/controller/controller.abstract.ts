import { Response, Router } from 'express';
import asyncHandler from 'express-async-handler';
import { StatusCodes } from 'http-status-codes';
import { injectable } from 'inversify';
import { HttpController } from './http-controller.interface.js';
import { Route } from '../types/route.interface.js';
import { createRequestHandler } from '../middleware/create-request-handler.js';
import { Logger } from '../../logger/index.js';

@injectable()
export abstract class Controller implements HttpController {
  public readonly router: Router = Router({ mergeParams: true });

  constructor(
    protected readonly logger: Logger
  ) {}

  protected addRoute(route: Route): void {
    const middlewareHandlers = (route.middlewares ?? []).map(createRequestHandler);

    this.router[route.method](route.path, ...middlewareHandlers, asyncHandler(route.handler.bind(this)));
    this.logger.info(`${this.constructor.name}: route registered ${route.method.toUpperCase()} ${route.path}`);
  }

  protected send<T>(res: Response, statusCode: StatusCodes, data: T): void {
    res.status(statusCode).json(data);
  }

  protected sendOk<T>(res: Response, data: T): void {
    this.send(res, StatusCodes.OK, data);
  }

  protected sendCreated<T>(res: Response, data: T): void {
    this.send(res, StatusCodes.CREATED, data);
  }

  protected sendNoContent(res: Response): void {
    res.status(StatusCodes.NO_CONTENT).end();
  }
}
