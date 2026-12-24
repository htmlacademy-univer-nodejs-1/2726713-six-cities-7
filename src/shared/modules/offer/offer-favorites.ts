import { Request } from 'express';
import { DocumentType } from '@typegoose/typegoose';
import { OfferEntity } from './offer.entity.js';
import { UserService } from '../user/user-service.interface.js';
import { getCurrentUserId } from '../../libs/rest/index.js';

type OfferWithFavoriteFlag = ReturnType<DocumentType<OfferEntity>['toObject']> & {
  isFavorite: boolean;
};

export function markFavorite(offer: DocumentType<OfferEntity>, isFavorite: boolean): OfferWithFavoriteFlag {
  return { ...offer.toObject({ virtuals: true }), isFavorite };
}

export function markFavorites(offers: DocumentType<OfferEntity>[], favoriteIds: Set<string>): OfferWithFavoriteFlag[] {
  return offers.map((offer) => markFavorite(offer, favoriteIds.has(offer.id)));
}

export async function findCurrentUserFavoriteIds(
  req: Request<unknown, unknown, unknown, unknown>,
  userService: UserService,
): Promise<Set<string>> {
  const userId = getCurrentUserId(req);
  return userId ? userService.findFavoriteIds(userId) : new Set<string>();
}
