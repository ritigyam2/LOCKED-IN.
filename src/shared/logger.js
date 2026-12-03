// Structured operational & error logger shared across frontend repository and backend API.

export const ErrorCategory = {
  VALIDATION: 'VALIDATION_ERROR',
  PERSISTENCE: 'PERSISTENCE_ERROR',
  NETWORK: 'NETWORK_ERROR',
  MIGRATION: 'MIGRATION_ERROR',
  UNEXPECTED: 'UNEXPECTED_ERROR',
};

export class AppError extends Error {
  constructor(category, message, { status = 500, context = null, cause = null } = {}) {
    super(message);
    this.name = 'AppError';
    this.category = category;
    this.status = status;
    this.context = context;
    if (cause) this.cause = cause;
  }
}

function sanitizeContext(ctx) {
  if (!ctx || typeof ctx !== 'object') return ctx ?? undefined;
  const copy = {};
  for (const [k, v] of Object.entries(ctx)) {
    if (/secret|token|password|key|auth/i.test(k)) {
      copy[k] = '[REDACTED]';
    } else {
      copy[k] = v;
    }
  }
  return copy;
}

export function logEvent(level, scope, message, meta = null) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    scope,
    message,
    ...(meta ? { meta: sanitizeContext(meta) } : {}),
  };

  if (level === 'error') {
    console.error(JSON.stringify(entry));
  } else if (level === 'warn') {
    console.warn(JSON.stringify(entry));
  } else {
    // Only emit info/debug when explicitly enabled in Node or dev
    const isNodeInfo =
      typeof process !== 'undefined' &&
      process.env &&
      process.env.LOG_LEVEL === 'debug';
    if (isNodeInfo) {
      console.info(JSON.stringify(entry));
    }
  }
  return entry;
}

export function logStructuredError(scope, error, extraMeta = null) {
  const category = error?.category || ErrorCategory.UNEXPECTED;
  const message = error?.message || 'Unexpected error';
  const meta = {
    category,
    ...(error?.context ? { context: error.context } : {}),
    ...(extraMeta ? extraMeta : {}),
  };
  return logEvent('error', scope, message, meta);
}
