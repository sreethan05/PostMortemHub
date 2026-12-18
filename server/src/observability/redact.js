export function redactSensitiveText(value) {
  return String(value ?? '')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[redacted MongoDB URI]')
    .replace(/(password|token|secret|api[_-]?key)(\s*[:=]\s*)[^,\s;&]+/gi, '$1$2[redacted]')
    .slice(0, 1_000);
}
