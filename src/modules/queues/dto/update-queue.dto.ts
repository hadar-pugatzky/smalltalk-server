import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsDefined, IsMongoId, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import type { ComplexCondition } from '../../complex-search/types/complex-search.types';
import { IsComplexCondition } from '../../complex-search/utils/is-complex-condition.util';

/** The fields of a queue that can change; the ones left out stay. */
export class QueueChangesDto {
  @IsOptional()
  @IsComplexCondition()
  public query?: ComplexCondition;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  public name?: string;

  @IsOptional()
  @IsMongoId()
  public application?: string;

  /** emails */
  @IsOptional()
  @ArrayNotEmpty()
  @IsString({ each: true })
  public admins?: string[];
}

/** `PATCH queues/:id`; the id is read from here, not from the path. */
export class UpdateQueueDto {
  @IsMongoId()
  public id!: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => QueueChangesDto)
  public queueChanges!: QueueChangesDto;
}
