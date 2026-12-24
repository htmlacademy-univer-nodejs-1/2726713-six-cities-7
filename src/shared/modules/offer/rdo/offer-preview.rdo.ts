import { Expose, Transform } from 'class-transformer';
import { LocationRdo } from './location.rdo.js';
import { City, OfferType } from '../../../types/index.js';
import { CITY_LOCATIONS } from '../../../const/index.js';

const RATING_ROUNDING_FACTOR = 10;

type CityRdo = {
  name: City;
  location: LocationRdo;
};

export class OfferPreviewRdo {
  @Expose()
  public id!: string;

  @Expose()
  public title!: string;

  @Expose()
  public type!: OfferType;

  @Expose()
  public price!: number;

  @Expose()
  @Transform(({ value }) => value ?? false)
  public isFavorite!: boolean;

  @Expose()
  public isPremium!: boolean;

  @Expose()
  public postDate!: Date;

  @Expose()
  @Transform(({ value }: { value: City }) => ({ name: value, location: CITY_LOCATIONS[value] }))
  public city!: CityRdo;

  @Expose()
  public previewImage!: string;

  @Expose()
  @Transform(({ value }: { value: number }) => Math.round(value * RATING_ROUNDING_FACTOR) / RATING_ROUNDING_FACTOR)
  public rating!: number;

  @Expose()
  public commentsCount!: number;
}
