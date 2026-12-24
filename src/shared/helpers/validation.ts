import { TransformFnParams } from 'class-transformer';
import { ValidateIf } from 'class-validator';

export function trimText({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export function validateIfDefined(): PropertyDecorator {
  return (target, propertyKey) => {
    const checkDefined = (dto: Record<string | symbol, unknown>) => dto[propertyKey] !== undefined;
    ValidateIf(checkDefined)(target, propertyKey);
  };
}
