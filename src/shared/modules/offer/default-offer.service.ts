import { DocumentType, types } from '@typegoose/typegoose';
import { inject, injectable } from 'inversify';
import { OfferService } from './offer-service.interface.js';
import { OfferEntity } from './offer.entity.js';
import { CreateOfferDto } from './dto/create-offer.dto.js';
import { UpdateOfferDto } from './dto/update-offer.dto.js';
import { DEFAULT_OFFERS_LIMIT, PREMIUM_OFFERS_LIMIT } from './offer.constant.js';
import type { CommentEntity } from '../comment/comment.entity.js';
import type { UserEntity } from '../user/user.entity.js';
import { Logger } from '../../libs/logger/index.js';
import { City, Component } from '../../types/index.js';

@injectable()
export class DefaultOfferService implements OfferService {
  constructor(
    @inject(Component.Logger) private readonly logger: Logger,
    @inject(Component.OfferModel) private readonly offerModel: types.ModelType<OfferEntity>,
    @inject(Component.CommentModel) private readonly commentModel: types.ModelType<CommentEntity>,
    @inject(Component.UserModel) private readonly userModel: types.ModelType<UserEntity>,
  ) {}

  public async create(dto: CreateOfferDto): Promise<DocumentType<OfferEntity>> {
    const result = await this.offerModel.create(dto);
    this.logger.info(`New offer created: ${dto.title}`);

    return result;
  }

  public async findById(offerId: string): Promise<DocumentType<OfferEntity>> {
    return this.offerModel.findById(offerId).populate('authorId').orFail().exec();
  }

  public async find(limit = DEFAULT_OFFERS_LIMIT): Promise<DocumentType<OfferEntity>[]> {
    return this.offerModel
      .find()
      .sort({ postDate: 'desc' })
      .limit(limit)
      .exec();
  }

  public async updateById(offerId: string, dto: UpdateOfferDto): Promise<DocumentType<OfferEntity>> {
    return this.offerModel
      .findByIdAndUpdate(offerId, dto, { returnDocument: 'after' })
      .populate('authorId')
      .orFail()
      .exec();
  }

  public async deleteById(offerId: string): Promise<DocumentType<OfferEntity> | null> {
    const deletedOffer = await this.offerModel.findByIdAndDelete(offerId).exec();

    if (!deletedOffer) {
      return null;
    }

    const { deletedCount } = await this.commentModel.deleteMany({ offerId }).exec();
    await this.userModel
      .updateMany({ favorites: offerId }, { $pull: { favorites: offerId } })
      .exec();

    this.logger.info(`Offer ${offerId} deleted together with ${deletedCount} comments`);

    return deletedOffer;
  }

  public async findPremiumByCity(city: City): Promise<DocumentType<OfferEntity>[]> {
    return this.offerModel
      .find({ city, isPremium: true })
      .sort({ postDate: 'desc' })
      .limit(PREMIUM_OFFERS_LIMIT)
      .exec();
  }

  public async findFavorites(userId: string): Promise<DocumentType<OfferEntity>[]> {
    const user = await this.userModel.findById(userId).select('favorites').exec();

    if (!user) {
      return [];
    }

    return this.offerModel
      .find({ _id: { $in: user.favorites } })
      .sort({ postDate: 'desc' })
      .exec();
  }

  public async exists(offerId: string): Promise<boolean> {
    return (await this.offerModel.exists({ _id: offerId })) !== null;
  }

  public async registerNewComment(offerId: string, rating: number): Promise<DocumentType<OfferEntity> | null> {
    return this.offerModel
      .findByIdAndUpdate(offerId, [
        {
          $set: {
            rating: {
              $divide: [
                { $add: [{ $multiply: ['$rating', '$commentsCount'] }, rating] },
                { $add: ['$commentsCount', 1] },
              ],
            },
            commentsCount: { $add: ['$commentsCount', 1] },
          },
        },
      ], { returnDocument: 'after' })
      .exec();
  }
}
