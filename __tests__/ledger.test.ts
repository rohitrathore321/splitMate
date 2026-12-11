import {
  equalSplit,
  groupBalances,
  outstanding,
  spending,
  suggestedPayments,
} from '../src/ledger';
import { parseMoney, validDate } from '../src/money';
import type { Data } from '../src/types';

const initial: Data = {
  expenses: [
    {
      id: 1,
      title: 'Lunch',
      category: 'Food',
      amount: 15000,
      date: '2026-12-11',
    },
  ],
  people: [{ id: 1, name: 'Ravi' }],
  loans: [
    {
      id: 1,
      title: 'Loan',
      person_id: 1,
      amount: 100000,
      date: '2026-12-11',
      direction: 'lent',
    },
  ],
  repayments: [{ id: 1, loan_id: 1, amount: 40000, date: '2026-12-11' }],
  groups: [{ id: 1, name: 'Dinner', closed: 0 }],
  members: [
    { id: 1, group_id: 1, is_self: 1, name: 'You' },
    { id: 2, group_id: 1, is_self: 0, name: 'Ravi' },
    { id: 3, group_id: 1, is_self: 0, name: 'Ananya' },
  ],
  groupExpenses: [
    {
      id: 1,
      group_id: 1,
      payer_id: 1,
      title: 'Dinner',
      category: 'Food',
      date: '2026-12-11',
      amount: 90000,
    },
  ],
  shares: [
    { expense_id: 1, member_id: 1, amount: 30000 },
    { expense_id: 1, member_id: 2, amount: 30000 },
    { expense_id: 1, member_id: 3, amount: 30000 },
  ],
  settlements: [],
};

test('splits odd paise without losing money', () => {
  expect(equalSplit(10000, [1, 2, 3]).map(share => share.amount)).toEqual([
    3334, 3333, 3333,
  ]);
  expect(() => equalSplit(10000, [])).toThrow();
});

test('includes a group share once and keeps repayments out of spending', () => {
  expect(spending('2026-12-11', initial)).toBe(45000);
  expect(spending('2026-12', initial)).toBe(45000);
  expect(spending('2026-11', initial)).toBe(0);
  expect(outstanding(initial.loans[0], initial)).toBe(60000);
});

test('applies a partial group settlement to both balances', () => {
  const data: Data = {
    ...initial,
    settlements: [
      {
        id: 1,
        group_id: 1,
        from_id: 2,
        to_id: 1,
        date: '2026-12-11',
        amount: 10000,
      },
    ],
  };
  const balances = groupBalances(1, data);
  expect(balances.map(item => item.amount)).toEqual([50000, -20000, -30000]);
  expect(
    suggestedPayments(balances).map(item => [
      item.from.id,
      item.to.id,
      item.amount,
    ]),
  ).toEqual([
    [2, 1, 20000],
    [3, 1, 30000],
  ]);
});

test('parses amounts exactly and rejects impossible dates', () => {
  expect(parseMoney('33.34')).toBe(3334);
  expect(() => parseMoney('1.005')).toThrow();
  expect(() => parseMoney('0')).toThrow();
  expect(() => validDate('2026-02-29')).toThrow();
  expect(validDate('2028-02-29')).toBe('2028-02-29');
});
