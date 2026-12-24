import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { LocationDto } from './location.dto.js';
import { IMAGE_URL_MESSAGE, IMAGE_URL_PATTERN, OFFER_IMAGES_COUNT } from '../offer.constant.js';
import { City, Good, OfferType } from '../../../types/index.js';
import { trimText, validateIfDefined } from '../../../helpers/index.js';

export class UpdateOfferDto {
  @validateIfDefined()
  @Transform(trimText)
  @IsString()
  @Length(10, 100)
  public title?: string;

  @validateIfDefined()
  @Transform(trimText)
  @IsString()
  @Length(20, 1024)
  public description?: string;

  @validateIfDefined()
  @IsEnum(City)
  public city?: City;

  @validateIfDefined()
  @Matches(IMAGE_URL_PATTERN, { message: IMAGE_URL_MESSAGE })
  @Length(1, 256)
  public previewImage?: string;

  @validateIfDefined()
  @IsArray()
  @ArrayMinSize(OFFER_IMAGES_COUNT)
  @ArrayMaxSize(OFFER_IMAGES_COUNT)
  @Matches(IMAGE_URL_PATTERN, { each: true, message: IMAGE_URL_MESSAGE })
  public images?: string[];

  @validateIfDefined()
  @IsBoolean()
  public isPremium?: boolean;

  @validateIfDefined()
  @IsEnum(OfferType)
  public type?: OfferType;

  @validateIfDefined()
  @IsInt()
  @Min(1)
  @Max(8)
  public bedrooms?: number;

  @validateIfDefined()
  @IsInt()
  @Min(1)
  @Max(10)
  public maxAdults?: number;

  @validateIfDefined()
  @IsInt()
  @Min(100)
  @Max(100_000)
  public price?: number;

  @validateIfDefined()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsEnum(Good, { each: true })
  public goods?: Good[];

  @validateIfDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationDto)
  public location?: LocationDto;
}
