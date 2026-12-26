// A tracker's saved days.
import { canEdit, list, put, remove } from './store.js';

export function createTracker(type) {
  const { table, key, field, options, ownerOnly = [] } = type;
  const rows = new Map(); // date -> row
  const option = (date) => options.find((o) => rows.has(date) && o.value === rows.get(date)[field]);
  return {
    type,
    row: (date) => rows.get(date),
    option,
    dates: () => [...rows.keys()].sort(),
    values: () => new Map([...rows].map(([date, row]) => [date, row[field]])),
    // How many days got each option, among the dates `included` accepts.
    count: (included) => options.map((o) => ({
      ...o, count: [...rows.keys()].filter((date) => included(date) && option(date) === o).length,
    })),
    async save(date, changes) {
      // Send the whole row, so changing the rating keeps the note.
      const row = { ...rows.get(date), ...changes, [key]: date };
      await put(table, key, row);
      rows.set(date, row);
    },
    async clear(date) {
      await remove(table, key, date);
      rows.delete(date);
    },
    async load() {
      const columns = [key, field, ...(canEdit ? ownerOnly : [])].join(',');
      for (const row of await list(table, key, columns)) rows.set(row[key], row);
    },
  };
}
