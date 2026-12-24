import { DocumentType, types } from '@typegoose/typegoose';
import { inject, injectable } from 'inversify';
import { UserService } from './user-service.interface.js';
import { UserEntity } from './user.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { Logger } from '../../libs/logger/index.js';
import { Component } from '../../types/index.js';
import { createSHA256 } from '../../helpers/index.js';

@injectable()
export class DefaultUserService implements UserService {
  constructor(
    @inject(Component.Logger) private readonly logger: Logger,
    @inject(Component.UserModel) private readonly userModel: types.ModelType<UserEntity>,
  ) {}

  public async create(dto: CreateUserDto, salt: string): Promise<DocumentType<UserEntity>> {
    const user = new UserEntity(dto);
    user.setPassword(dto.password, salt);

    const result = await this.userModel.create(user);
    this.logger.info(`New user created: ${user.email}`);

    return result;
  }

  public async findById(userId: string): Promise<DocumentType<UserEntity>> {
    return this.userModel.findById(userId).orFail().exec();
  }

  public async exists(userId: string): Promise<boolean> {
    return (await this.userModel.exists({ _id: userId })) !== null;
  }

  public async findByEmail(email: string): Promise<DocumentType<UserEntity> | null> {
    return this.userModel.findOne({ email }).exec();
  }

  public async findOrCreate(dto: CreateUserDto, salt: string): Promise<DocumentType<UserEntity>> {
    const existedUser = await this.findByEmail(dto.email);

    if (existedUser) {
      return existedUser;
    }

    return this.create(dto, salt);
  }

  public async updateById(userId: string, dto: UpdateUserDto): Promise<DocumentType<UserEntity>> {
    return this.userModel.findByIdAndUpdate(userId, dto, { returnDocument: 'after' }).orFail().exec();
  }

  public async addToFavorites(userId: string, offerId: string): Promise<DocumentType<UserEntity> | null> {
    return this.userModel
      .findByIdAndUpdate(userId, { $addToSet: { favorites: offerId } }, { returnDocument: 'after' })
      .exec();
  }

  public async removeFromFavorites(userId: string, offerId: string): Promise<DocumentType<UserEntity> | null> {
    return this.userModel
      .findByIdAndUpdate(userId, { $pull: { favorites: offerId } }, { returnDocument: 'after' })
      .exec();
  }

  public async findFavoriteIds(userId: string): Promise<Set<string>> {
    const user = await this.userModel.findById(userId).select('favorites').exec();
    const favoriteIds = new Set<string>();

    user?.favorites.forEach((offerId) => favoriteIds.add(offerId.toString()));

    return favoriteIds;
  }

  public async verifyPassword(email: string, password: string, salt: string): Promise<DocumentType<UserEntity> | null> {
    const user = await this.findByEmail(email);

    if (user && user.getPassword() === createSHA256(password, salt)) {
      return user;
    }

    return null;
  }
}
