import { ValidateBy } from 'class-validator';
import { isComplexCondition } from './query-shape.util';

/** Validates that a body field is a `ComplexCondition`. */
export const IsComplexCondition = (): PropertyDecorator =>
  ValidateBy({
    name: 'isComplexCondition',
    validator: { validate: isComplexCondition, defaultMessage: () => 'query must be a ComplexCondition' },
  });
