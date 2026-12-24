import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import express, { Express, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { inject, injectable } from 'inversify';
import { Logger } from '../shared/libs/logger/index.js';
import { Config, RestSchema } from '../shared/libs/config/index.js';
import { DatabaseClient } from '../shared/libs/database-client/index.js';
import { ExceptionFilter, HttpController, NotFoundError, createRequestHandler } from '../shared/libs/rest/index.js';
import { AuthenticateMiddleware, AuthService } from '../shared/modules/auth/index.js';
import { Component } from '../shared/types/index.js';
import { getMongoURI } from '../shared/helpers/index.js';
import { STATIC_DIRECTORY, STATIC_ROUTE, UPLOAD_ROUTE } from '../shared/const/index.js';
import { CORS_ORIGIN_SEPARATOR } from './rest.constant.js';

@injectable()
export class RestApplication {
  private readonly server: Express = express();

  constructor(
    @inject(Component.Logger) private readonly logger: Logger,
    @inject(Component.Config) private readonly config: Config<RestSchema>,
    @inject(Component.DatabaseClient) private readonly databaseClient: DatabaseClient,
    @inject(Component.ExceptionFilter) private readonly exceptionFilter: ExceptionFilter,
    @inject(Component.OfferController) private readonly offerController: HttpController,
    @inject(Component.CityController) private readonly cityController: HttpController,
    @inject(Component.UserController) private readonly userController: HttpController,
    @inject(Component.AuthController) private readonly authController: HttpController,
    @inject(Component.CommentController) private readonly commentController: HttpController,
    @inject(Component.FavoriteController) private readonly favoriteController: HttpController,
    @inject(Component.AuthService) private readonly authService: AuthService,
  ) {}

  private async initDatabase(): Promise<void> {
    const mongoUri = getMongoURI(
      this.config.get('DB_USER'),
      this.config.get('DB_PASSWORD'),
      this.config.get('DB_HOST'),
      this.config.get('DB_PORT'),
      this.config.get('DB_NAME'),
    );

    return this.databaseClient.connect(mongoUri);
  }

  private async initStaticFiles(): Promise<void> {
    const uploadDirectory = resolve(this.config.get('UPLOAD_DIRECTORY'));
    await mkdir(uploadDirectory, { recursive: true });

    this.server.use(UPLOAD_ROUTE, express.static(uploadDirectory));
    this.server.use(STATIC_ROUTE, express.static(resolve(STATIC_DIRECTORY)));
    this.logger.info(`Uploaded files: ${uploadDirectory} → ${UPLOAD_ROUTE}`);
  }

  private initCors(): void {
    const allowedOrigins = this.config.get('CORS_ORIGIN').trim().split(CORS_ORIGIN_SEPARATOR);
    this.server.use(cors({ origin: allowedOrigins }));
    this.logger.info(`CORS allowed origins: ${allowedOrigins.join(', ')}`);
  }

  private initMiddleware(): void {
    this.server.use(express.json());
    this.server.use(createRequestHandler(new AuthenticateMiddleware(this.authService)));
  }

  private initControllers(): void {
    this.server.use('/offers/:offerId/comments', this.commentController.router);
    this.server.use('/offers', this.offerController.router);
    this.server.use('/cities', this.cityController.router);
    this.server.use('/users/me/favorites', this.favoriteController.router);
    this.server.use('/users', this.userController.router);
    this.server.use('/auth', this.authController.router);

    this.server.use((req: Request) => {
      throw new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`);
    });
  }

  private initExceptionFilters(): void {
    this.server.use(async (error: Error, req: Request, res: Response, next: NextFunction) => {
      await this.exceptionFilter.handle(error, req, res, next);
    });
  }

  private async initServer(): Promise<void> {
    const httpServer = this.server.listen(this.config.get('PORT'));
    await once(httpServer, 'listening');
  }

  public async init(): Promise<void> {
    this.logger.info('Application initialization');
    this.logger.info(`Get value from env $PORT: ${this.config.get('PORT')}`);

    this.logger.info('Init database…');
    await this.initDatabase();
    this.logger.info('Init database completed');

    this.initCors();
    this.logger.info('CORS registered');

    await this.initStaticFiles();
    this.logger.info('Static files registered');

    this.initMiddleware();
    this.logger.info('App-level middleware registered');

    this.initControllers();
    this.logger.info('Controllers registered');

    this.initExceptionFilters();
    this.logger.info('Exception filter registered');

    await this.initServer();
    this.logger.info(`Server started on http://localhost:${this.config.get('PORT')}`);
  }
}
