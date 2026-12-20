type Pokemon = { id: number; name: string; type: string[] };

function isLabel(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 64;
}

export function parseCatalog(data: unknown): Pokemon[] {
  if (!Array.isArray(data) || data.length < 151)
    throw new Error('Incomplete catalog');
  return data.slice(0, 151).map((item, index) => {
    if (
      item?.id !== index + 1 ||
      !isLabel(item.name) ||
      !Array.isArray(item.type) ||
      !item.type.length ||
      !item.type.every(isLabel)
    ) {
      throw new Error('Invalid catalog entry');
    }
    return { id: item.id, name: item.name, type: item.type };
  });
}
