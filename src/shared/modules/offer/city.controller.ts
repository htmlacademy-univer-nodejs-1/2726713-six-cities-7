import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { OfferService } from './offer-service.interface.js';
import { OfferPreviewRdo } from './rdo/offer-preview.rdo.js';
import { findCurrentUserFavoriteIds, markFavorites } from './offer-favorites.js';
import { UserService } from '../user/user-service.interface.js';
import { BadRequestError, Controller, HttpMethod } from '../../libs/rest/index.js';
import { Logger } from '../../libs/logger/index.js';
import { City, Component } from '../../types/index.js';
import { mapToResponse } from '../../helpers/index.js';

const CITY_NAMES: string[] = Object.values(City);

type CityParams = {
  city: string;
};

function isCity(value: string): value is City {
  return CITY_NAMES.includes(value);
}

@injectable()
export class CityController extends Controller {
  constructor(
    @inject(Component.Logger) logger: Logger,
    @inject(Component.OfferService) private readonly offerService: OfferService,
    @inject(Component.UserService) private readonly userService: UserService,
  ) {
    super(logger);

    this.addRoute({ path: '/:city/premium', method: HttpMethod.Get, handler: this.index });
  }

  public async index(req: Request<CityParams>, res: Response): Promise<void> {
    const { city } = req.params;

    if (!isCity(city)) {
      throw new BadRequestError(`Unknown city «${city}». Available: ${CITY_NAMES.join(', ')}`);
    }

    const offers = await this.offerService.findPremiumByCity(city);
    const favoriteIds = await findCurrentUserFavoriteIds(req, this.userService);
    this.sendOk(res, mapToResponse(OfferPreviewRdo, markFavorites(offers, favoriteIds)));
  }
}
