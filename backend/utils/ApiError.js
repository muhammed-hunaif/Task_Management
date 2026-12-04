class ApiError extends Error {
  /**
   * @param {number} statusCode HTTP status
   * @param {string} message    Human-readable message
   * @param {Array}  [errors]   Field-level validation errors
   * @param {string} [code]     Machine-readable code, e.g. TOKEN_EXPIRED
   */
  constructor(statusCode, message, errors, code) {
    super(message);
    this.statusCode = statusCode;
    if (errors) this.errors = errors;
    if (code) this.code = code;
  }
}

module.exports = ApiError;
