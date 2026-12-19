import { IsMongoId, IsOptional, IsString } from 'class-validator';
import { PagingDto } from '../../../shared/dto/paging.dto';

/** `GET queues`: `userMail` keeps the queues of one admin, `searchValue` the names that contain it. */
export class GetQueuesDto extends PagingDto {
  @IsOptional()
  @IsString()
  public userMail?: string;

  @IsOptional()
  @IsString()
  public searchValue?: string;

  @IsOptional()
  @IsMongoId()
  public application?: string;
}
