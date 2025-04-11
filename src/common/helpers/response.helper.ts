export class ApiResponse<T> {
  constructor(
    public readonly status: number,
    public readonly message: string,
    public readonly data?: T,
  ) {}

  static success<T>(message: string, data?: T): ApiResponse<T> {
    return new ApiResponse<T>(200, message, data);
  }

  static created<T>(message: string, data?: T): ApiResponse<T> {
    return new ApiResponse<T>(201, message, data);
  }

  static error<T>(status: number, message: string, data?: T): ApiResponse<T> {
    return new ApiResponse<T>(status, message, data);
  }
}
