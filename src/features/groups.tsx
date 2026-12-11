import React, { useState } from 'react';
import { categories } from '../types';
import { Alert, Share as NativeShare } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Button,
  Card,
  Choices,
  Field,
  FormActions,
  Heading,
  Note,
  Page,
  Row,
  Section,
  required,
} from '../components/ui';
import { useLedger } from '../database/LedgerProvider';
import type { Statement } from '../database/client';
import { equalSplit, groupBalances, suggestedPayments } from '../ledger';
import { dateLabel, money, parseMoney, today, validDate } from '../money';
import { type Routes, useAppNavigation } from '../navigation/types';

export function GroupsScreen() {
  const { data } = useLedger();
  const navigation = useAppNavigation();
  return (
    <Page>
      <Heading
        title="Groups"
        subtitle="Split bills for trips, roommates and everyday plans."
      />
      <Button
        label="+ New group"
        onPress={() => navigation.navigate('GroupForm')}
      />
      <Card>
        {data.groups.length ? (
          data.groups.map(group => (
            <Row
              key={group.id}
              title={group.name}
              detail={
                data.members.filter(member => member.group_id === group.id)
                  .length +
                ' members' +
                (group.closed ? ' · Closed' : '')
              }
              onPress={() =>
                navigation.navigate('GroupDetails', { groupId: group.id })
              }
            />
          ))
        ) : (
          <Note>Create a group to share your first expense.</Note>
        )}
      </Card>
    </Page>
  );
}

export function GroupForm({
  navigation,
}: NativeStackScreenProps<Routes, 'GroupForm'>) {
  const { save } = useLedger();
  const [name, setName] = useState('');
  const [names, setNames] = useState('');
  return (
    <Page>
      <Heading
        title="New group"
        subtitle="You are added as a member automatically."
      />
      <Field
        label="Group name"
        value={name}
        onChangeText={setName}
        maxLength={60}
        placeholder="Goa weekend"
      />
      <Field
        label="Other members, separated by commas"
        value={names}
        onChangeText={setNames}
        autoCapitalize="words"
        placeholder="Ravi, Ananya"
        maxLength={320}
      />
      <FormActions
        label="Create group"
        onSubmit={async () => {
          const groupName = required(name, 'a group name');
          const members = names
            .split(',')
            .map(item => item.trim())
            .filter(Boolean);
          if (!members.length)
            throw new Error('Add at least one other member.');
          const distinct = new Set([
            'you',
            ...members.map(item => item.toLowerCase()),
          ]);
          if (distinct.size !== members.length + 1)
            throw new Error('Use a distinct name for each member.');
          await save([
            ['INSERT INTO groups (name) VALUES (?)', [groupName]],
            [
              'INSERT INTO members (group_id, name, is_self) VALUES ((SELECT MAX(id) FROM groups), ?, 1)',
              ['You'],
            ],
            ...members.map(
              (member): Statement => [
                'INSERT INTO members (group_id, name) VALUES ((SELECT MAX(id) FROM groups), ?)',
                [member],
              ],
            ),
          ]);
          navigation.goBack();
        }}
      />
    </Page>
  );
}

export function GroupDetails({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'GroupDetails'>) {
  const { data, save } = useLedger();
  const { groupId } = route.params;
  const group = data.groups.find(item => item.id === groupId);
  if (!group)
    return (
      <Page>
        <Heading title="Group unavailable" />
      </Page>
    );
  const expenses = data.groupExpenses.filter(item => item.group_id === groupId);
  const balances = groupBalances(groupId, data);
  const payments = suggestedPayments(balances);
  const memberName = (id: number) =>
    balances.find(item => item.member.id === id)?.member.name ?? '';
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const paidBy = new Map<number, number>();
  expenses.forEach(item =>
    paidBy.set(item.payer_id, (paidBy.get(item.payer_id) ?? 0) + item.amount),
  );
  const actualPayments = data.settlements.filter(
    item => item.group_id === groupId,
  );
  function balanceLabel(amount: number) {
    return amount > 0
      ? 'Receives ' + money(amount)
      : amount < 0
      ? 'Owes ' + money(-amount)
      : 'Settled';
  }
  async function share() {
    try {
      await NativeShare.share({
        message: [
          group?.name,
          'Total spent: ' + money(total),
          ...balances.map(
            item =>
              item.member.name +
              ' — paid ' +
              money(paidBy.get(item.member.id) ?? 0) +
              ' · ' +
              balanceLabel(item.amount),
          ),
          ...payments.map(
            item =>
              item.from.name + ' → ' + item.to.name + ': ' + money(item.amount),
          ),
        ].join('\n'),
      });
    } catch {
      Alert.alert('Unable to share', 'Try again in a moment.');
    }
  }
  async function toggleClosed() {
    try {
      await save([
        [
          'UPDATE groups SET closed=? WHERE id=?',
          [group?.closed ? 0 : 1, groupId],
        ],
      ]);
    } catch {
      Alert.alert('Unable to update group', 'Try again in a moment.');
    }
  }
  return (
    <Page>
      <Heading
        title={group.name}
        subtitle={
          group.closed ? 'Closed group' : 'Shared expenses and balances'
        }
      />
      <Card>
        <Row title="Total spent" value={money(total)} />
      </Card>
      {group.closed ? null : (
        <Button
          label="+ Add group expense"
          onPress={() => navigation.navigate('GroupExpenseForm', { groupId })}
        />
      )}
      <Section>Balances</Section>
      <Card>
        {balances.map(item => (
          <Row
            key={item.member.id}
            title={item.member.name}
            detail={'Paid ' + money(paidBy.get(item.member.id) ?? 0)}
            value={balanceLabel(item.amount)}
          />
        ))}
      </Card>
      <Section>Settle up</Section>
      <Card>
        {payments.length ? (
          payments.map(item => (
            <Row
              key={item.from.id + ':' + item.to.id}
              title={item.from.name + ' → ' + item.to.name}
              detail="Tap to record a payment"
              value={money(item.amount)}
              onPress={() =>
                navigation.navigate('Settlement', {
                  groupId,
                  fromId: item.from.id,
                  toId: item.to.id,
                })
              }
            />
          ))
        ) : (
          <Note>Everyone is settled up.</Note>
        )}
      </Card>
      <Section>Expenses</Section>
      <Card>
        {expenses.length ? (
          expenses.map(item => (
            <Row
              key={item.id}
              title={item.title}
              detail={
                memberName(item.payer_id) +
                ' paid · ' +
                item.category +
                ' · ' +
                dateLabel(item.date)
              }
              value={money(item.amount)}
              onPress={
                group.closed
                  ? undefined
                  : () =>
                      navigation.navigate('GroupExpenseForm', {
                        groupId,
                        expenseId: item.id,
                      })
              }
            />
          ))
        ) : (
          <Note>No group expenses yet.</Note>
        )}
      </Card>
      {actualPayments.length ? (
        <>
          <Section>Payment history</Section>
          <Card>
            {actualPayments.map(item => (
              <Row
                key={item.id}
                title={
                  memberName(item.from_id) + ' → ' + memberName(item.to_id)
                }
                detail={dateLabel(item.date)}
                value={money(item.amount)}
              />
            ))}
          </Card>
        </>
      ) : null}
      <Button label="Share summary" secondary onPress={share} />
      {group.closed || payments.length === 0 ? (
        <Button
          label={group.closed ? 'Reopen group' : 'Close group'}
          secondary
          onPress={toggleClosed}
        />
      ) : null}
    </Page>
  );
}

export function GroupExpenseForm({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'GroupExpenseForm'>) {
  const { data, save } = useLedger();
  const { groupId, expenseId } = route.params;
  const group = data.groups.find(item => item.id === groupId);
  const members = data.members.filter(item => item.group_id === groupId);
  const expense = data.groupExpenses.find(
    item => item.id === expenseId && item.group_id === groupId,
  );
  const savedShares = data.shares.filter(item => item.expense_id === expenseId);
  const [title, setTitle] = useState(expense?.title ?? '');
  const [amount, setAmount] = useState(
    expense ? (expense.amount / 100).toFixed(2) : '',
  );
  const [date, setDate] = useState(expense?.date ?? today());
  const [payer, setPayer] = useState(expense?.payer_id ?? members[0]?.id);
  const [category, setCategory] = useState(expense?.category ?? categories[0]);
  const [participants, setParticipants] = useState(
    expense
      ? savedShares.map(item => item.member_id)
      : members.map(item => item.id),
  );
  const [custom, setCustom] = useState(() =>
    Object.fromEntries(
      savedShares.map(item => [item.member_id, (item.amount / 100).toFixed(2)]),
    ),
  );
  const [method, setMethod] = useState<'Equal' | 'Custom'>(() => {
    if (!expense || !savedShares.length) return 'Equal';
    const equal = equalSplit(
      expense.amount,
      savedShares.map(item => item.member_id),
    );
    return savedShares.every(
      (share, index) => share.amount === equal[index].amount,
    )
      ? 'Equal'
      : 'Custom';
  });
  const [acknowledged, setAcknowledged] = useState('');
  if (!group || group.closed)
    return (
      <Page>
        <Heading title="Group is unavailable for editing" />
      </Page>
    );
  const choices = members.map(item => ({ value: item.id, label: item.name }));
  const selectedMembers = members.filter(item =>
    participants.includes(item.id),
  );

  async function submit() {
    const value = parseMoney(amount);
    const description = required(title, 'a description');
    const entryDate = validDate(date);
    if (payer === undefined) throw new Error('Select who paid.');
    if (!selectedMembers.length)
      throw new Error('Select at least one participant.');
    const shares =
      method === 'Equal'
        ? equalSplit(
            value,
            selectedMembers.map(item => item.id),
          )
        : selectedMembers.map(item => ({
            member_id: item.id,
            amount: /^0(?:\.0{1,2})?$/.test(custom[item.id]?.trim() ?? '')
              ? 0
              : parseMoney(custom[item.id] ?? ''),
          }));
    if (shares.reduce((sum, share) => sum + share.amount, 0) !== value) {
      throw new Error('Custom shares must add up to ' + money(value) + '.');
    }
    const stamp = [payer, value, entryDate].join('/');
    if (
      stamp !== acknowledged &&
      data.groupExpenses.some(
        item =>
          item.id !== expenseId &&
          item.group_id === groupId &&
          item.payer_id === payer &&
          item.amount === value &&
          item.date === entryDate,
      )
    ) {
      setAcknowledged(stamp);
      throw new Error(
        'A matching amount and payer already exist on this date. Tap Save again to keep both.',
      );
    }
    const statements: Statement[] = expense
      ? [
          [
            'UPDATE group_expenses SET payer_id=?, title=?, amount=?, category=?, date=? WHERE id=?',
            [payer, description, value, category, entryDate, expense.id],
          ],
          ['DELETE FROM shares WHERE expense_id=?', [expense.id]],
        ]
      : [
          [
            'INSERT INTO group_expenses (group_id, payer_id, title, amount, category, date) VALUES (?, ?, ?, ?, ?, ?)',
            [groupId, payer, description, value, category, entryDate],
          ],
        ];
    shares.forEach(item =>
      statements.push(
        expense
          ? [
              'INSERT INTO shares (expense_id, member_id, amount) VALUES (?, ?, ?)',
              [expense.id, item.member_id, item.amount],
            ]
          : [
              'INSERT INTO shares (expense_id, member_id, amount) VALUES ((SELECT MAX(id) FROM group_expenses), ?, ?)',
              [item.member_id, item.amount],
            ],
      ),
    );
    await save(statements);
    navigation.goBack();
  }
  function remove() {
    if (!expense) return;
    Alert.alert(
      'Delete this expense?',
      'The group balances will be recalculated.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await save([
                ['DELETE FROM group_expenses WHERE id=?', [expense.id]],
              ]);
              navigation.goBack();
            } catch {
              Alert.alert('Could not delete', 'Try again in a moment.');
            }
          },
        },
      ],
    );
  }
  return (
    <Page>
      <Heading
        title={expense ? 'Edit group expense' : 'New group expense'}
        subtitle={group.name}
      />
      <Field
        label="Description"
        value={title}
        onChangeText={setTitle}
        maxLength={80}
        placeholder="Dinner"
      />
      <Field
        label="Bill total (₹)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
      />
      <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <Choices
        label="Category"
        values={categories.map(value => ({ value, label: value }))}
        selected={[category]}
        onSelect={setCategory}
      />
      <Choices
        label="Paid by"
        values={choices}
        selected={payer === undefined ? [] : [payer]}
        onSelect={setPayer}
      />
      <Choices
        label="Split between"
        values={choices}
        selected={participants}
        onSelect={id =>
          setParticipants(previous =>
            previous.includes(id)
              ? previous.filter(item => item !== id)
              : [...previous, id],
          )
        }
      />
      <Choices<'Equal' | 'Custom'>
        label="Split method"
        values={[
          { value: 'Equal', label: 'Equal' },
          { value: 'Custom', label: 'Custom amounts' },
        ]}
        selected={[method]}
        onSelect={setMethod}
      />
      {method === 'Custom'
        ? selectedMembers.map(item => (
            <Field
              key={item.id}
              label={item.name + ' share (₹)'}
              value={custom[item.id] ?? ''}
              onChangeText={text =>
                setCustom(previous => ({ ...previous, [item.id]: text }))
              }
              keyboardType="decimal-pad"
            />
          ))
        : null}
      <FormActions label="Save expense" onSubmit={submit} />
      {expense ? (
        <Button label="Delete expense" secondary onPress={remove} />
      ) : null}
    </Page>
  );
}

export function SettlementForm({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Settlement'>) {
  const { data, save } = useLedger();
  const { groupId, fromId, toId } = route.params;
  const suggestion = suggestedPayments(groupBalances(groupId, data)).find(
    item => item.from.id === fromId && item.to.id === toId,
  );
  const [amount, setAmount] = useState(
    suggestion ? (suggestion.amount / 100).toFixed(2) : '',
  );
  const [date, setDate] = useState(today);
  if (!suggestion)
    return (
      <Page>
        <Heading title="Payment already settled" />
      </Page>
    );
  return (
    <Page>
      <Heading
        title="Record payment"
        subtitle={
          suggestion.from.name +
          ' → ' +
          suggestion.to.name +
          ' · ' +
          money(suggestion.amount) +
          ' due'
        }
      />
      <Field
        label="Amount paid (₹)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
      />
      <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <FormActions
        label="Save payment"
        onSubmit={async () => {
          const paid = parseMoney(amount);
          if (paid > suggestion.amount)
            throw new Error('Amount exceeds this suggested payment.');
          await save([
            [
              'INSERT INTO settlements (group_id, from_id, to_id, amount, date) VALUES (?, ?, ?, ?, ?)',
              [groupId, fromId, toId, paid, validDate(date)],
            ],
          ]);
          navigation.goBack();
        }}
      />
    </Page>
  );
}
