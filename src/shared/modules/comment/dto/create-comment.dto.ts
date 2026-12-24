import { Transform } from 'class-transformer';
import { IsInt, IsString, Length, Max, Min } from 'class-validator';
import { trimText } from '../../../helpers/index.js';

export class CreateCommentDto {
  @Transform(trimText)
  @IsString()
  @Length(5, 1024)
  public text!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  public rating!: number;

  public offerId!: string;
  public authorId!: string;
}
