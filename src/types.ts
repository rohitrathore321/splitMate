export const categories = ['Food', 'Travel', 'Shopping', 'Bills', 'Other'];
export type Direction = 'lent' | 'borrowed';
export type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
};
export type Person = { id: number; name: string };
export type Loan = {
  id: number;
  person_id: number;
  title: string;
  amount: number;
  direction: Direction;
  date: string;
};
export type Repayment = {
  id: number;
  loan_id: number;
  amount: number;
  date: string;
};
export type Group = { id: number; name: string; closed: number };
export type Member = {
  id: number;
  group_id: number;
  name: string;
  is_self: number;
};
export type GroupExpense = {
  id: number;
  group_id: number;
  payer_id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
};
export type Share = { expense_id: number; member_id: number; amount: number };
export type Settlement = {
  id: number;
  group_id: number;
  from_id: number;
  to_id: number;
  amount: number;
  date: string;
};

export type Data = {
  expenses: Expense[];
  people: Person[];
  loans: Loan[];
  repayments: Repayment[];
  groups: Group[];
  members: Member[];
  groupExpenses: GroupExpense[];
  shares: Share[];
  settlements: Settlement[];
};
