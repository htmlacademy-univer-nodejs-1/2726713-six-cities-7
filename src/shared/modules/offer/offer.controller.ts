import { Request, Response } from 'express';
import { DocumentType, isDocument } from '@typegoose/typegoose';
import { inject, injectable } from 'inversify';
import { OfferService } from './offer-service.interface.js';
import { OfferEntity } from './offer.entity.js';
import { CreateOfferDto } from './dto/create-offer.dto.js';
import { UpdateOfferDto } from './dto/update-offer.dto.js';
import { OfferRdo } from './rdo/offer.rdo.js';
import { OfferPreviewRdo } from './rdo/offer-preview.rdo.js';
import { findCurrentUserFavoriteIds, markFavorite, markFavorites } from './offer-favorites.js';
import { UserService } from '../user/user-service.interface.js';
import {
  BadRequestError,
  Controller,
  DocumentExistsMiddleware,
  ForbiddenError,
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

type OffersQuery = {
  limit?: string;
};

@injectable()
export class OfferController extends Controller {
  constructor(
    @inject(Component.Logger) logger: Logger,
    @inject(Component.OfferService) private readonly offerService: OfferService,
    @inject(Component.UserService) private readonly userService: UserService,
  ) {
    super(logger);

    const requireUser = new RequireCurrentUserMiddleware();
    const validateOfferId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId');

    this.addRoute({ path: '/', method: HttpMethod.Get, handler: this.index });
    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [requireUser, new ValidateDtoMiddleware(CreateOfferDto)],
    });
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Get,
      handler: this.show,
      middlewares: [validateOfferId, offerExists],
    });
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Patch,
      handler: this.update,
      middlewares: [requireUser, validateOfferId, new ValidateDtoMiddleware(UpdateOfferDto), offerExists],
    });
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Delete,
      handler: this.remove,
      middlewares: [requireUser, validateOfferId, offerExists],
    });
  }

  private parseLimit(limit?: string): number | undefined {
    if (limit === undefined) {
      return undefined;
    }

    const parsedLimit = Number(limit);

    if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
      throw new BadRequestError(`Parameter limit must be a positive integer, got «${limit}»`);
    }

    return parsedLimit;
  }

  private checkAuthor(offer: DocumentType<OfferEntity>, userId: string): void {
    const authorId = isDocument(offer.authorId) ? offer.authorId.id : String(offer.authorId);

    if (authorId !== userId) {
      throw new ForbiddenError(`Offer ${offer.id} belongs to another user`);
    }
  }

  public async index(req: Request<unknown, unknown, unknown, OffersQuery>, res: Response): Promise<void> {
    const offers = await this.offerService.find(this.parseLimit(req.query.limit));
    const favoriteIds = await findCurrentUserFavoriteIds(req, this.userService);
    this.sendOk(res, mapToResponse(OfferPreviewRdo, markFavorites(offers, favoriteIds)));
  }

  public async create(req: Request<unknown, unknown, CreateOfferDto>, res: Response): Promise<void> {
    const authorId = requireCurrentUserId(req);
    const offer = await this.offerService.create({ ...req.body, authorId });
    const createdOffer = await this.offerService.findById(offer.id);
    this.sendCreated(res, mapToResponse(OfferRdo, markFavorite(createdOffer, false)));
  }

  public async show(req: Request<OfferParams>, res: Response): Promise<void> {
    const offer = await this.offerService.findById(req.params.offerId);
    const favoriteIds = await findCurrentUserFavoriteIds(req, this.userService);
    this.sendOk(res, mapToResponse(OfferRdo, markFavorite(offer, favoriteIds.has(offer.id))));
  }

  public async update(req: Request<OfferParams, unknown, UpdateOfferDto>, res: Response): Promise<void> {
    const userId = requireCurrentUserId(req);
    this.checkAuthor(await this.offerService.findById(req.params.offerId), userId);

    if (Object.keys(req.body).length === 0) {
      throw new BadRequestError('Nothing to update: pass at least one field');
    }

    const updatedOffer = await this.offerService.updateById(req.params.offerId, req.body);
    const favoriteIds = await this.userService.findFavoriteIds(userId);
    this.sendOk(res, mapToResponse(OfferRdo, markFavorite(updatedOffer, favoriteIds.has(updatedOffer.id))));
  }

  public async remove(req: Request<OfferParams>, res: Response): Promise<void> {
    const userId = requireCurrentUserId(req);
    this.checkAuthor(await this.offerService.findById(req.params.offerId), userId);
    await this.offerService.deleteById(req.params.offerId);
    this.sendNoContent(res);
  }
}
