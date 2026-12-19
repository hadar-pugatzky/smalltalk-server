import { ArrayMaxSize, ArrayMinSize, IsISO8601, IsMongoId, IsOptional, IsString } from 'class-validator';
import type { ComplexCondition } from '../types/complex-search.types';
import { IsComplexCondition } from '../utils/is-complex-condition.util';

/** What every search body holds: the query, a `[from, to]` window, one application and an optional free text. */
export class SearchBodyDto {
  @IsComplexCondition()
  public query!: ComplexCondition;

  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  @IsISO8601({}, { each: true })
  public dateRange!: [string, string];

  @IsMongoId()
  public application!: string;

  @IsOptional()
  @IsString()
  public searchValue?: string;
}
