import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Button,
  Card,
  Heading,
  Note,
  Page,
  Row,
  Section,
  palette,
} from '../components/ui';
import { useLedger } from '../database/LedgerProvider';
import { groupBalances, outstanding, spending } from '../ledger';
import { dateLabel, money, today } from '../money';
import { useAppNavigation } from '../navigation/types';

export function HomeScreen() {
  const { data } = useLedger();
  const navigation = useAppNavigation();
  const [quickAdd, setQuickAdd] = useState<'loan' | 'group'>();
  const now = today();
  const month = now.slice(0, 7);
  const monthLabel = new Date().toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  const groupAmounts = data.groups.flatMap(group =>
    groupBalances(group.id, data)
      .filter(item => item.member.is_self)
      .map(item => item.amount),
  );
  const loanAmounts = data.loans.map(
    item => outstanding(item, data) * (item.direction === 'lent' ? 1 : -1),
  );
  const balances = [...groupAmounts, ...loanAmounts];
  const receivable = balances.reduce(
    (sum, amount) => sum + Math.max(0, amount),
    0,
  );
  const payable = balances.reduce(
    (sum, amount) => sum + Math.max(0, -amount),
    0,
  );
  const me = new Set(
    data.members.filter(item => item.is_self).map(item => item.id),
  );
  const ownShares = new Map(
    data.shares
      .filter(item => me.has(item.member_id))
      .map(item => [item.expense_id, item.amount]),
  );
  const activity = [
    ...data.expenses.map(item => ({
      ...item,
      key: 'personal-' + item.id,
      description: item.category,
    })),
    ...data.groupExpenses.flatMap(item => {
      const amount = ownShares.get(item.id);
      return amount
        ? [
            {
              ...item,
              amount,
              key: 'group-' + item.id,
              description: 'Your group share',
            },
          ]
        : [];
    }),
  ]
    .sort((first, second) => second.date.localeCompare(first.date))
    .slice(0, 5);

  return (
    <Page>
      <Heading title="SplitMate" subtitle="Your daily money tracker" />
      <View style={styles.hero}>
        <Text style={styles.heroLabel}>Spent today</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.heroAmount}>
          {money(spending(now, data))}
        </Text>
        <View style={styles.heroLine} />
        <View style={styles.heroFooter}>
          <Text style={styles.heroLabel}>{monthLabel}</Text>
          <Text style={styles.heroMonth}>{money(spending(month, data))}</Text>
        </View>
      </View>
      <View style={styles.metrics}>
        <View style={styles.metric}>
          <Note>To receive</Note>
          <Text style={styles.number}>{money(receivable)}</Text>
        </View>
        <View style={styles.metric}>
          <Note>To pay</Note>
          <Text style={styles.number}>{money(payable)}</Text>
        </View>
      </View>
      <Section>Quick add</Section>
      <Button
        label="+ Personal expense"
        onPress={() => navigation.navigate('ExpenseForm')}
      />
      <Button
        label="+ Udhaar"
        secondary
        onPress={() => {
          if (!data.people.length) navigation.navigate('NewPerson');
          else setQuickAdd(quickAdd === 'loan' ? undefined : 'loan');
        }}
      />
      {quickAdd === 'loan' ? (
        <Card>
          <Note>Choose a person</Note>
          {data.people.map(item => (
            <Row
              key={item.id}
              title={item.name}
              onPress={() => {
                setQuickAdd(undefined);
                navigation.navigate('LoanForm', { personId: item.id });
              }}
            />
          ))}
        </Card>
      ) : null}
      <Button
        label="+ Group expense"
        secondary
        onPress={() => {
          if (!data.groups.some(item => !item.closed))
            navigation.navigate('GroupForm');
          else setQuickAdd(quickAdd === 'group' ? undefined : 'group');
        }}
      />
      {quickAdd === 'group' ? (
        <Card>
          <Note>Choose a group</Note>
          {data.groups
            .filter(item => !item.closed)
            .map(item => (
              <Row
                key={item.id}
                title={item.name}
                onPress={() => {
                  setQuickAdd(undefined);
                  navigation.navigate('GroupExpenseForm', { groupId: item.id });
                }}
              />
            ))}
        </Card>
      ) : null}
      <Section>Recent spending</Section>
      <Card>
        {activity.length ? (
          activity.map(item => (
            <Row
              key={item.key}
              title={item.title}
              detail={item.description + ' · ' + dateLabel(item.date)}
              value={money(item.amount)}
            />
          ))
        ) : (
          <Note>Your personal expenses and group shares will appear here.</Note>
        )}
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: palette.dark,
    borderRadius: 24,
    padding: 21,
    gap: 10,
  },
  heroLabel: { color: '#DAE8DB', fontSize: 15, fontWeight: '600' },
  heroAmount: {
    color: palette.lime,
    fontSize: 44,
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  heroLine: { height: 1, backgroundColor: '#527561', marginVertical: 4 },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  heroMonth: { color: palette.white, fontSize: 15, fontWeight: '800' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: {
    flexGrow: 1,
    minWidth: '44%',
    padding: 14,
    gap: 4,
    borderRadius: 18,
    borderColor: palette.line,
    borderWidth: 1,
    backgroundColor: palette.white,
  },
  number: { fontSize: 19, fontWeight: '800', color: palette.accent },
});
