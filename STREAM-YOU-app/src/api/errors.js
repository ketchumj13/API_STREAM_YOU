export const ERROR_CODES = {
  CONFIG_REQUIRED: 'CONFIG_REQUIRED',
  HTTP_ERROR: 'HTTP_ERROR',
  RATE_LIMIT: 'RATE_LIMIT',
  UNKNOWN: 'UNKNOWN',
};

export class IntegrationError extends Error {
  constructor(message, { code = ERROR_CODES.UNKNOWN, status, details, cause } = {}) {
    super(message);
    this.name = 'IntegrationError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.cause = cause;
  }
}

export function ensureConfig(value, message, details) {
  if (!value) {
    throw new IntegrationError(message, {
      code: ERROR_CODES.CONFIG_REQUIRED,
      details,
    });
  }
}
