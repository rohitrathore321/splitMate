const formatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
});

export const money = (paise: number) => formatter.format(paise / 100);

export function parseMoney(input: string): number {
  const value = input.trim();
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(value)) {
    throw new Error('Enter a rupee amount with up to two decimal places.');
  }
  const [rupees, fraction = ''] = value.split('.');
  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, '0'));
  if (paise < 1) throw new Error('Amount must be greater than zero.');
  return paise;
}

export function today(date = new Date()): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0'))
    .join('-');
}

export function validDate(value: string): string {
  const date = new Date(value + 'T00:00:00');
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(date.getTime()) ||
    today(date) !== value
  ) {
    throw new Error('Enter a valid date in YYYY-MM-DD format.');
  }
  return value;
}

export function dateLabel(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
