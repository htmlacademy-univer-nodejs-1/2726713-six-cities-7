import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { CommentService } from './comment-service.interface.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { CommentRdo } from './rdo/comment.rdo.js';
import { OfferService } from '../offer/offer-service.interface.js';
import {
  Controller,
  DocumentExistsMiddleware,
  HttpMethod,
  requireCurrentUserId,
  RequireCurrentUserMiddleware,
  ValidateDtoMiddleware,
  ValidateObjectIdMiddleware,
} from '../../libs/rest/index.js';
import { Logger } from '../../libs/logger/index.js';
import { Component } from '../../types/index.js';
import { mapToResponse } from '../../helpers/index.js';

type OfferParams = {
  offerId: string;
};

@injectable()
export class CommentController extends Controller {
  constructor(
    @inject(Component.Logger) logger: Logger,
    @inject(Component.CommentService) private readonly commentService: CommentService,
    @inject(Component.OfferService) private readonly offerService: OfferService,
  ) {
    super(logger);

    const validateOfferId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId');

    this.addRoute({
      path: '/',
      method: HttpMethod.Get,
      handler: this.index,
      middlewares: [validateOfferId, offerExists],
    });
    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [new RequireCurrentUserMiddleware(), validateOfferId, new ValidateDtoMiddleware(CreateCommentDto), offerExists],
    });
  }

  public async index(req: Request<OfferParams>, res: Response): Promise<void> {
    const comments = await this.commentService.findByOfferId(req.params.offerId);
    this.sendOk(res, mapToResponse(CommentRdo, comments));
  }

  public async create(req: Request<OfferParams, unknown, CreateCommentDto>, res: Response): Promise<void> {
    const comment = await this.commentService.create({
      ...req.body,
      offerId: req.params.offerId,
      authorId: requireCurrentUserId(req),
    });
    this.sendCreated(res, mapToResponse(CommentRdo, comment));
  }
}
