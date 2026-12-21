import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TAVOR_CONNECTION } from '../../shared/consts/connections.consts';
import { ALERT_RULE_SCHEMA, AlertRule } from '../../shared/schemas/alert-rule.schema';
import { AlertRuleController } from './alert-rule.controller';
import { AlertRuleService } from './alert-rule.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: AlertRule.name, schema: ALERT_RULE_SCHEMA }], TAVOR_CONNECTION)],
  controllers: [AlertRuleController],
  providers: [AlertRuleService],
})
export class AlertRuleModule {}
