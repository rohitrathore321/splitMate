import type { Data, Loan, Member, Share } from './types';

export function equalSplit(
  amount: number,
  members: number[],
): Omit<Share, 'expense_id'>[] {
  if (members.length === 0) throw new Error('Select at least one participant.');
  const base = Math.floor(amount / members.length);
  const remainder = amount % members.length;
  return members.map((member_id, index) => ({
    member_id,
    amount: base + Number(index < remainder),
  }));
}

export function outstanding(loan: Loan, data: Data) {
  return (
    loan.amount -
    data.repayments
      .filter(item => item.loan_id === loan.id)
      .reduce((sum, item) => sum + item.amount, 0)
  );
}

export function groupBalances(groupId: number, data: Data) {
  const members = data.members.filter(member => member.group_id === groupId);
  const amounts = new Map(members.map(member => [member.id, 0]));
  const adjust = (id: number, delta: number) => {
    amounts.set(id, (amounts.get(id) ?? 0) + delta);
  };
  const expenses = data.groupExpenses.filter(item => item.group_id === groupId);
  const expenseIds = new Set(expenses.map(item => item.id));
  expenses.forEach(item => adjust(item.payer_id, item.amount));
  data.shares
    .filter(item => expenseIds.has(item.expense_id))
    .forEach(item => adjust(item.member_id, -item.amount));
  data.settlements
    .filter(item => item.group_id === groupId)
    .forEach(item => {
      adjust(item.from_id, item.amount);
      adjust(item.to_id, -item.amount);
    });
  return members.map(member => ({
    member,
    amount: amounts.get(member.id) ?? 0,
  }));
}

export function suggestedPayments(balances: ReturnType<typeof groupBalances>) {
  const owes = balances
    .filter(item => item.amount < 0)
    .map(item => ({ ...item, amount: -item.amount }));
  const receives = balances
    .filter(item => item.amount > 0)
    .map(item => ({ ...item }));
  const payments: { from: Member; to: Member; amount: number }[] = [];
  let from = 0;
  let to = 0;
  while (from < owes.length && to < receives.length) {
    const amount = Math.min(owes[from].amount, receives[to].amount);
    payments.push({ from: owes[from].member, to: receives[to].member, amount });
    owes[from].amount -= amount;
    receives[to].amount -= amount;
    if (owes[from].amount === 0) from += 1;
    if (receives[to].amount === 0) to += 1;
  }
  return payments;
}

export function spending(datePrefix: string, data: Data) {
  const sharedExpenses = new Set(
    data.groupExpenses
      .filter(item => item.date.startsWith(datePrefix))
      .map(item => item.id),
  );
  const ownMembers = new Set(
    data.members.filter(member => member.is_self).map(member => member.id),
  );
  const shared = data.shares
    .filter(
      item =>
        sharedExpenses.has(item.expense_id) && ownMembers.has(item.member_id),
    )
    .reduce((sum, item) => sum + item.amount, 0);
  return (
    shared +
    data.expenses
      .filter(item => item.date.startsWith(datePrefix))
      .reduce((sum, item) => sum + item.amount, 0)
  );
}
