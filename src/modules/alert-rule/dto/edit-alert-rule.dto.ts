import { IsBoolean, IsMongoId, IsOptional } from 'class-validator';
import { CreateAlertRuleDto } from './create-alert-rule.dto';

/** `PUT alert-rule/edit`: as create, and the rule's id. */
export class EditAlertRuleDto extends CreateAlertRuleDto {
  @IsMongoId()
  public _id!: string;

  /** turns the rule on or off; not sent = as it was. Not in the reference */
  @IsOptional()
  @IsBoolean()
  public isActive?: boolean;
}
