import { Transform } from 'class-transformer';
import { IsArray, IsBoolean, IsMongoId, IsNotEmpty, IsString } from 'class-validator';
import type { ComplexCondition } from '../../complex-search/types/complex-search.types';
import { IsComplexCondition } from '../../complex-search/utils/is-complex-condition.util';

/** `POST alert-rule/create`. The names differ from the stored rule's, as in the reference. */
export class CreateAlertRuleDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  public name!: string;

  /** application id */
  @IsMongoId()
  public chatApp!: string;

  @IsComplexCondition()
  public query!: ComplexCondition;

  /** emails of who else is alerted */
  @IsArray()
  @IsString({ each: true })
  public users!: string[];

  /** emails */
  @IsArray()
  @IsString({ each: true })
  public editors!: string[];

  @IsBoolean()
  public isSendMail!: boolean;
}
