import { ArrayNotEmpty, IsMongoId, IsNotEmpty, IsString } from 'class-validator';
import type { ComplexCondition } from '../../complex-search/types/complex-search.types';
import { IsComplexCondition } from '../../complex-search/utils/is-complex-condition.util';

/** `POST queues/save`. */
export class SaveQueueDto {
  @IsComplexCondition()
  public query!: ComplexCondition;

  @IsString()
  @IsNotEmpty()
  public name!: string;

  @IsMongoId()
  public application!: string;

  /** emails */
  @ArrayNotEmpty()
  @IsString({ each: true })
  public admins!: string[];
}
