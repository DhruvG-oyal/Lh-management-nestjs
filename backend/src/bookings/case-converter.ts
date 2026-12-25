// Postgres columns are snake_case (lt_number), but the frontend expects
// camelCase (ltNumber). These helpers convert rows before we send them.

type Row = Record<string, unknown>;

function snakeToCamel(key: string): string {
  return key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

export function rowToCamelCase(row: Row): Row {
  const result: Row = {};
  for (const [key, value] of Object.entries(row)) {
    result[snakeToCamel(key)] = value;
  }
  return result;
}

export function rowsToCamelCase(rows: Row[]): Row[] {
  return rows.map(rowToCamelCase);
}
