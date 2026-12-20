export function parseId(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,9}$/.test(value)) return null;
  const id = Number(value);
  return id <= 2147483647 ? id : null;
}

export function parseContent(value: unknown) {
  if (typeof value !== 'string' || value.includes('\0')) return null;
  const content = value.trim();
  return content.length && content.length <= 255 ? content : null;
}
