import { OfferGenerator } from './offer-generator.interface.js';
import { City, Good, MockServerData, OfferType } from '../../types/index.js';
import { CITY_LOCATIONS } from '../../const/index.js';
import {
  generateRandomValue,
  getRandomBoolean,
  getRandomItem,
  getRandomItems,
} from '../../helpers/index.js';

const CITIES = Object.values(City);
const OFFER_TYPES = Object.values(OfferType);
const GOODS = Object.values(Good);

const IMAGES_COUNT = 6;
const MIN_RATING = 1;
const MAX_RATING = 5;
const RATING_DECIMALS = 1;
const MIN_BEDROOMS = 1;
const MAX_BEDROOMS = 8;
const MIN_ADULTS = 1;
const MAX_ADULTS = 10;
const MIN_PRICE = 100;
const MAX_PRICE = 100_000;

const MAX_DAYS_AGO = 30;
const MS_IN_DAY = 24 * 60 * 60 * 1000;

const LOCATION_OFFSET = 0.05;
const COORDINATE_DECIMALS = 6;

export class TSVOfferGenerator implements OfferGenerator {
  constructor(
    private readonly mockData: MockServerData
  ) {}

  public generate(): string {
    const city = getRandomItem(CITIES);
    const { latitude, longitude } = CITY_LOCATIONS[city];
    const author = getRandomItem(this.mockData.users);
    const postDate = new Date(Date.now() - generateRandomValue(0, MAX_DAYS_AGO * MS_IN_DAY));

    return [
      getRandomItem(this.mockData.titles),
      getRandomItem(this.mockData.descriptions),
      postDate.toISOString(),
      city,
      getRandomItem(this.mockData.previewImages),
      getRandomItems(this.mockData.images, IMAGES_COUNT).join(';'),
      getRandomBoolean(),
      getRandomBoolean(),
      generateRandomValue(MIN_RATING, MAX_RATING, RATING_DECIMALS),
      getRandomItem(OFFER_TYPES),
      generateRandomValue(MIN_BEDROOMS, MAX_BEDROOMS),
      generateRandomValue(MIN_ADULTS, MAX_ADULTS),
      generateRandomValue(MIN_PRICE, MAX_PRICE),
      getRandomItems(GOODS).join(';'),
      author.name,
      author.email,
      author.avatarPath ?? '',
      author.type,
      generateRandomValue(latitude - LOCATION_OFFSET, latitude + LOCATION_OFFSET, COORDINATE_DECIMALS),
      generateRandomValue(longitude - LOCATION_OFFSET, longitude + LOCATION_OFFSET, COORDINATE_DECIMALS),
    ].join('\t');
  }
}
