import { BadRequestError } from 'routing-controllers';
import { ValidationError } from 'class-validator';

/** 统一的 400 业务异常：携带 class-validator 风格的错误明细。 */
export class BadArgusException extends BadRequestError {
  public errors: ValidationError[];

  constructor(errors: ValidationError[] = [], message = 'Invalid arguments') {
    super(message);
    // 父类会重置原型，这里恢复以让 instanceof 正常工作。
    Object.setPrototypeOf(this, BadArgusException.prototype);
    this.errors = errors;
  }

  toJson() {
    return {
      status: this.httpCode,
      errors: this.errors,
    };
  }
}
