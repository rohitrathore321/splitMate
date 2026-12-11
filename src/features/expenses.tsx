import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Button,
  Card,
  Choices,
  Field,
  FormActions,
  Heading,
  Page,
  Row,
  required,
} from '../components/ui';
import { useLedger } from '../database/LedgerProvider';
import { dateLabel, money, parseMoney, today, validDate } from '../money';
import { type Routes, useAppNavigation } from '../navigation/types';

import { categories } from '../types';

export function ExpensesScreen() {
  const { data } = useLedger();
  const navigation = useAppNavigation();
  const [period, setPeriod] = useState('Month');
  const now = today();
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const items = data.expenses.filter(item => {
    if (period === 'Today') return item.date === now;
    if (period === 'Week')
      return item.date >= today(monday) && item.date <= now;
    if (period === 'Month') return item.date.startsWith(now.slice(0, 7));
    return true;
  });
  return (
    <Page>
      <Heading title="Expenses" subtitle="Track what you spend on your own." />
      <Button
        label="+ Add expense"
        onPress={() => navigation.navigate('ExpenseForm')}
      />
      <Choices
        label="Period"
        values={['Today', 'Week', 'Month', 'All'].map(value => ({
          value,
          label: value,
        }))}
        selected={[period]}
        onSelect={setPeriod}
      />
      <Card>
        <Row
          title="Personal total"
          value={money(items.reduce((sum, item) => sum + item.amount, 0))}
        />
      </Card>
      <Card>
        {items.length ? (
          items.map(item => (
            <Row
              key={item.id}
              title={item.title}
              detail={item.category + ' · ' + dateLabel(item.date)}
              value={money(item.amount)}
              onPress={() =>
                navigation.navigate('ExpenseForm', { id: item.id })
              }
            />
          ))
        ) : (
          <Text>No expenses in this period.</Text>
        )}
      </Card>
    </Page>
  );
}

export function ExpenseForm({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'ExpenseForm'>) {
  const { data, save } = useLedger();
  const existing = data.expenses.find(item => item.id === route.params?.id);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [amount, setAmount] = useState(
    existing ? (existing.amount / 100).toFixed(2) : '',
  );
  const [date, setDate] = useState(existing?.date ?? today());
  const [category, setCategory] = useState(existing?.category ?? categories[0]);
  async function submit() {
    const values = [
      required(title, 'a description'),
      parseMoney(amount),
      category,
      validDate(date),
    ];
    await save(
      existing
        ? [
            [
              'UPDATE expenses SET title=?, amount=?, category=?, date=? WHERE id=?',
              [...values, existing.id],
            ],
          ]
        : [
            [
              'INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)',
              values,
            ],
          ],
    );
    navigation.goBack();
  }
  function remove() {
    if (!existing) return;
    Alert.alert('Delete this expense?', 'Your spending total will update.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await save([['DELETE FROM expenses WHERE id=?', [existing.id]]]);
            navigation.goBack();
          } catch {
            Alert.alert('Could not delete', 'Try again in a moment.');
          }
        },
      },
    ]);
  }
  return (
    <Page>
      <Heading title={existing ? 'Edit expense' : 'New expense'} />
      <Field
        label="Description"
        value={title}
        onChangeText={setTitle}
        maxLength={80}
        placeholder="Lunch"
      />
      <Field
        label="Amount (₹)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />
      <Choices
        label="Category"
        values={categories.map(value => ({ value, label: value }))}
        selected={[category]}
        onSelect={setCategory}
      />
      <Field
        label="Date (YYYY-MM-DD)"
        value={date}
        onChangeText={setDate}
        autoCapitalize="none"
      />
      <FormActions label="Save expense" onSubmit={submit} />
      {existing ? (
        <Button label="Delete expense" onPress={remove} secondary />
      ) : null}
    </Page>
  );
}
