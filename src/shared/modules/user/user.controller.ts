import { join, resolve } from 'node:path';
import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { UserService } from './user-service.interface.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UserRdo } from './rdo/user.rdo.js';
import { UserAvatarRdo } from './rdo/user-avatar.rdo.js';
import { AVATAR_FIELD_NAME, AVATAR_MAX_FILE_SIZE, AVATAR_MIME_TYPES } from './user.constant.js';
import { isUploadedAvatar } from './avatar-path.js';
import {
  ConflictError,
  Controller,
  DocumentExistsMiddleware,
  ForbiddenError,
  getCurrentUserId,
  HttpMethod,
  requireCurrentUserId,
  RequireCurrentUserMiddleware,
  requireUploadedFile,
  UploadFileMiddleware,
  ValidateDtoMiddleware,
  ValidateObjectIdMiddleware,
} from '../../libs/rest/index.js';
import { Config, RestSchema } from '../../libs/config/index.js';
import { Logger } from '../../libs/logger/index.js';
import { Component } from '../../types/index.js';
import { deleteFile, getErrorMessage, mapToResponse } from '../../helpers/index.js';

type UserParams = {
  userId: string;
};

@injectable()
export class UserController extends Controller {
  private readonly uploadDirectory: string;

  constructor(
    @inject(Component.Logger) logger: Logger,
    @inject(Component.UserService) private readonly userService: UserService,
    @inject(Component.Config) private readonly config: Config<RestSchema>,
  ) {
    super(logger);

    this.uploadDirectory = resolve(this.config.get('UPLOAD_DIRECTORY'));

    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [new ValidateDtoMiddleware(CreateUserDto)],
    });
    this.addRoute({
      path: '/:userId/avatar',
      method: HttpMethod.Post,
      handler: this.uploadAvatar,
      middlewares: [
        new RequireCurrentUserMiddleware(),
        new ValidateObjectIdMiddleware('userId'),
        new UploadFileMiddleware({
          directory: this.uploadDirectory,
          fieldName: AVATAR_FIELD_NAME,
          allowedTypes: AVATAR_MIME_TYPES,
          maxFileSize: AVATAR_MAX_FILE_SIZE,
        }),
        new DocumentExistsMiddleware(this.userService, 'User', 'userId'),
      ],
    });
  }

  private async removePreviousAvatar(avatarPath?: string): Promise<void> {
    if (!isUploadedAvatar(avatarPath)) {
      return;
    }

    const filePath = join(this.uploadDirectory, avatarPath);

    try {
      await deleteFile(filePath);
    } catch (error) {
      this.logger.warn(`Cannot remove previous avatar ${filePath}: ${getErrorMessage(error)}`);
    }
  }

  public async create(req: Request<unknown, unknown, CreateUserDto>, res: Response): Promise<void> {
    if (getCurrentUserId(req)) {
      throw new ForbiddenError('Only anonymous clients can register');
    }

    const existingUser = await this.userService.findByEmail(req.body.email);

    if (existingUser) {
      throw new ConflictError(`User with email «${req.body.email}» already exists`);
    }

    const user = await this.userService.create(req.body, this.config.get('SALT'));
    this.sendCreated(res, mapToResponse(UserRdo, user));
  }

  public async uploadAvatar(req: Request<UserParams>, res: Response): Promise<void> {
    const { userId } = req.params;

    if (userId !== requireCurrentUserId(req)) {
      throw new ForbiddenError('You can change only your own avatar');
    }

    const { filename } = requireUploadedFile(req);
    const { avatarPath: previousAvatarPath } = await this.userService.findById(userId);
    const user = await this.userService.updateById(userId, { avatarPath: filename });
    await this.removePreviousAvatar(previousAvatarPath);

    this.sendOk(res, mapToResponse(UserAvatarRdo, user));
  }
}
