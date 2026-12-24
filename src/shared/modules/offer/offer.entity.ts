import { defaultClasses, getModelForClass, modelOptions, prop, Ref } from '@typegoose/typegoose';
import { City, Good, OfferType } from '../../types/index.js';
import { UserEntity } from '../user/index.js';

@modelOptions({ schemaOptions: { _id: false } })
class LocationEntity {
  @prop({ required: true })
  public latitude!: number;

  @prop({ required: true })
  public longitude!: number;
}

@modelOptions({
  schemaOptions: {
    collection: 'offers',
    timestamps: true,
  },
})
export class OfferEntity extends defaultClasses.TimeStamps {
  @prop({ required: true, trim: true, minlength: 10, maxlength: 100 })
  public title!: string;

  @prop({ required: true, trim: true, minlength: 20, maxlength: 1024 })
  public description!: string;

  @prop({ required: true, default: () => new Date() })
  public postDate!: Date;

  @prop({ required: true, type: () => String, enum: City })
  public city!: City;

  @prop({ required: true })
  public previewImage!: string;

  @prop({ required: true, type: () => [String] })
  public images!: string[];

  @prop({ required: true, default: false })
  public isPremium!: boolean;

  @prop({ required: true, default: 0, min: 0, max: 5 })
  public rating!: number;

  @prop({ required: true, type: () => String, enum: OfferType })
  public type!: OfferType;

  @prop({ required: true, min: 1, max: 8 })
  public bedrooms!: number;

  @prop({ required: true, min: 1, max: 10 })
  public maxAdults!: number;

  @prop({ required: true, min: 100, max: 100_000 })
  public price!: number;

  @prop({ required: true, type: () => [String], enum: Good })
  public goods!: Good[];

  @prop({ required: true, ref: () => UserEntity })
  public authorId!: Ref<UserEntity>;

  @prop({ required: true, default: 0 })
  public commentsCount!: number;

  @prop({ required: true, type: () => LocationEntity })
  public location!: LocationEntity;
}

export const OfferModel = getModelForClass(OfferEntity);
