/** 通用 HTTP 响应 */
export class ApiResponse<T = any> {
  success: boolean;
  errorMsg: string;
  data: T;

  constructor(success: boolean, errorMsg: string, data: T) {
    this.success = success;
    this.errorMsg = errorMsg;
    this.data = data;
  }

  static ok<T>(data: T): ApiResponse<T> {
    return new ApiResponse(true, "", data);
  }

  static fail(errorMsg: string): ApiResponse<null> {
    return new ApiResponse(false, errorMsg, null);
  }
}
