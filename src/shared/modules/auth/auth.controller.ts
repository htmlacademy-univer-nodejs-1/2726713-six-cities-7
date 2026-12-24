import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { AuthService } from './auth-service.interface.js';
import { LoginUserDto } from './dto/login-user.dto.js';
import { LoggedUserRdo } from './rdo/logged-user.rdo.js';
import { UserService } from '../user/user-service.interface.js';
import { UserRdo } from '../user/rdo/user.rdo.js';
import {
  Controller,
  HttpMethod,
  requireCurrentUserId,
  RequireCurrentUserMiddleware,
  UnauthorizedError,
  ValidateDtoMiddleware,
} from '../../libs/rest/index.js';
import { Config, RestSchema } from '../../libs/config/index.js';
import { Logger } from '../../libs/logger/index.js';
import { Component } from '../../types/index.js';
import { mapToResponse } from '../../helpers/index.js';

@injectable()
export class AuthController extends Controller {
  constructor(
    @inject(Component.Logger) logger: Logger,
    @inject(Component.UserService) private readonly userService: UserService,
    @inject(Component.AuthService) private readonly authService: AuthService,
    @inject(Component.Config) private readonly config: Config<RestSchema>,
  ) {
    super(logger);

    this.addRoute({
      path: '/login',
      method: HttpMethod.Post,
      handler: this.login,
      middlewares: [new ValidateDtoMiddleware(LoginUserDto)],
    });
    this.addRoute({
      path: '/me',
      method: HttpMethod.Get,
      handler: this.show,
      middlewares: [new RequireCurrentUserMiddleware()],
    });
  }

  public async login(req: Request<unknown, unknown, LoginUserDto>, res: Response): Promise<void> {
    const user = await this.userService.verifyPassword(req.body.email, req.body.password, this.config.get('SALT'));

    if (!user) {
      throw new UnauthorizedError('Incorrect email or password');
    }

    const token = await this.authService.createToken(user.id);
    this.sendOk(res, mapToResponse(LoggedUserRdo, { ...user.toObject({ virtuals: true }), token }));
  }

  public async show(req: Request, res: Response): Promise<void> {
    const user = await this.userService.findById(requireCurrentUserId(req));
    this.sendOk(res, mapToResponse(UserRdo, user));
  }
}
