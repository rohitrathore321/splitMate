import React, { useState } from 'react';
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
import { outstanding } from '../ledger';
import { dateLabel, money, parseMoney, today, validDate } from '../money';
import { type Routes, useAppNavigation } from '../navigation/types';
import type { Direction } from '../types';

function directionLabel(direction: Direction) {
  return direction === 'lent'
    ? 'I lent · Maine diya'
    : 'I borrowed · Maine liya';
}

export function PeopleScreen() {
  const { data } = useLedger();
  const navigation = useAppNavigation();
  return (
    <Page>
      <Heading
        title="Udhaar"
        subtitle="Keep track of money lent and borrowed."
      />
      <Button
        label="+ Add person"
        onPress={() => navigation.navigate('NewPerson')}
      />
      <Card>
        {data.people.length ? (
          data.people.map(person => {
            const loans = data.loans.filter(
              loan => loan.person_id === person.id,
            );
            const lent = loans
              .filter(loan => loan.direction === 'lent')
              .reduce((sum, loan) => sum + outstanding(loan, data), 0);
            const borrowed = loans
              .filter(loan => loan.direction === 'borrowed')
              .reduce((sum, loan) => sum + outstanding(loan, data), 0);
            return (
              <Row
                key={person.id}
                title={person.name}
                detail={
                  money(lent) + ' to receive · ' + money(borrowed) + ' to pay'
                }
                onPress={() =>
                  navigation.navigate('PersonLedger', { personId: person.id })
                }
              />
            );
          })
        ) : (
          <Note>Add someone to start their ledger.</Note>
        )}
      </Card>
    </Page>
  );
}

export function PersonForm({
  navigation,
}: NativeStackScreenProps<Routes, 'NewPerson'>) {
  const { data, save } = useLedger();
  const [name, setName] = useState('');
  return (
    <Page>
      <Heading title="Add a person" />
      <Field
        label="Name"
        value={name}
        onChangeText={setName}
        maxLength={60}
        autoCapitalize="words"
      />
      <FormActions
        label="Save person"
        onSubmit={async () => {
          const value = required(name, 'a name');
          if (
            data.people.some(
              person => person.name.toLowerCase() === value.toLowerCase(),
            )
          ) {
            throw new Error('This person already has a ledger.');
          }
          await save([['INSERT INTO people (name) VALUES (?)', [value]]]);
          navigation.goBack();
        }}
      />
    </Page>
  );
}

export function PersonLedger({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'PersonLedger'>) {
  const { data } = useLedger();
  const person = data.people.find(item => item.id === route.params.personId);
  if (!person)
    return (
      <Page>
        <Heading title="Person unavailable" />
      </Page>
    );
  const loans = data.loans.filter(item => item.person_id === person.id);
  return (
    <Page>
      <Heading title={person.name} subtitle="Loan and repayment history" />
      <Button
        label="+ Record udhaar"
        onPress={() => navigation.navigate('LoanForm', { personId: person.id })}
      />
      <Section>Ledger</Section>
      {loans.length ? (
        loans.map(loan => {
          const due = outstanding(loan, data);
          return (
            <Card key={loan.id}>
              <Row
                title={loan.title}
                detail={
                  directionLabel(loan.direction) + ' · ' + dateLabel(loan.date)
                }
                value={money(loan.amount)}
              />
              <Note>{due ? money(due) + ' pending' : 'Repaid in full'}</Note>
              {data.repayments
                .filter(item => item.loan_id === loan.id)
                .map(item => (
                  <Row
                    key={item.id}
                    title="Repayment"
                    detail={dateLabel(item.date)}
                    value={money(item.amount)}
                  />
                ))}
              {due > 0 ? (
                <Button
                  secondary
                  label="Record repayment"
                  onPress={() =>
                    navigation.navigate('RepaymentForm', { loanId: loan.id })
                  }
                />
              ) : null}
            </Card>
          );
        })
      ) : (
        <Card>
          <Note>No loans recorded yet.</Note>
        </Card>
      )}
    </Page>
  );
}

export function LoanForm({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'LoanForm'>) {
  const { save } = useLedger();
  const [direction, setDirection] = useState<Direction>('lent');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  return (
    <Page>
      <Heading title="Record udhaar" />
      <Choices<Direction>
        label="Direction"
        values={(['lent', 'borrowed'] as const).map(value => ({
          value,
          label: directionLabel(value),
        }))}
        selected={[direction]}
        onSelect={setDirection}
      />
      <Field
        label="Note (optional)"
        value={title}
        onChangeText={setTitle}
        maxLength={80}
      />
      <Field
        label="Amount (₹)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
      />
      <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <FormActions
        label="Save loan"
        onSubmit={async () => {
          await save([
            [
              'INSERT INTO loans (person_id, title, amount, direction, date) VALUES (?, ?, ?, ?, ?)',
              [
                route.params.personId,
                title.trim() || 'Loan',
                parseMoney(amount),
                direction,
                validDate(date),
              ],
            ],
          ]);
          navigation.goBack();
        }}
      />
    </Page>
  );
}

export function RepaymentForm({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'RepaymentForm'>) {
  const { data, save } = useLedger();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const loan = data.loans.find(item => item.id === route.params.loanId);
  if (!loan)
    return (
      <Page>
        <Heading title="Loan unavailable" />
      </Page>
    );
  const due = outstanding(loan, data);
  return (
    <Page>
      <Heading title="Record repayment" subtitle={money(due) + ' pending'} />
      <Field
        label="Amount (₹)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
      />
      <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <FormActions
        label="Save repayment"
        onSubmit={async () => {
          const paid = parseMoney(amount);
          const paymentDate = validDate(date);
          if (paid > due)
            throw new Error('Amount exceeds the pending balance.');
          if (paymentDate < loan.date)
            throw new Error(
              'Repayment date must be on or after the loan date.',
            );
          await save([
            [
              'INSERT INTO repayments (loan_id, amount, date) VALUES (?, ?, ?)',
              [loan.id, paid, paymentDate],
            ],
          ]);
          navigation.goBack();
        }}
      />
    </Page>
  );
}
