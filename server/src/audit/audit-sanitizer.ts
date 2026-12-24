const SENSITIVE_KEY_PATTERN = /(password|hash|token|secret|cookie|authorization|jwt|session)/i;

/**
 * Recursively strips any credential, token, secret, or cookie keys from audit
 * metadata so sensitive data can never be persisted to `audit_logs`.
 */
export function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined | null,
): Record<string, unknown> {
  if (!input || typeof input !== 'object') {
    return {};
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      continue;
    }
    if (value === null || value === undefined) {
      sanitized[key] = value ?? null;
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        item && typeof item === 'object' && !Array.isArray(item)
          ? sanitizeAuditMetadata(item as Record<string, unknown>)
          : item,
      );
    } else if (typeof value === 'object' && !(value instanceof Date)) {
      sanitized[key] = sanitizeAuditMetadata(value as Record<string, unknown>);
    } else {
      sanitized[key] = value instanceof Date ? value.toISOString() : value;
    }
  }
  return sanitized;
}
