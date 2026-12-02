import type { SortingValue, Tour } from '../types';

export function sortTours(tours: Tour[], sorting: SortingValue | null) {
  if (!sorting) {
    return tours;
  }

  const direction = sorting.order === 'asc' ? 1 : -1;
  return [...tours].sort((a, b) => {
    const difference = sorting.type === 'dates.start'
      ? a.dates.start.localeCompare(b.dates.start)
      : a.price.USD - b.price.USD;
    return direction * difference;
  });
}
