import {
  useNavigation,
  type NavigatorScreenParams,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type Tabs = {
  Home: undefined;
  Expenses: undefined;
  Udhaar: undefined;
  Groups: undefined;
};

export type Routes = {
  Main: NavigatorScreenParams<Tabs> | undefined;
  ExpenseForm: { id?: number } | undefined;
  NewPerson: undefined;
  PersonLedger: { personId: number };
  LoanForm: { personId: number };
  RepaymentForm: { loanId: number };
  GroupForm: undefined;
  GroupDetails: { groupId: number };
  GroupExpenseForm: { groupId: number; expenseId?: number };
  Settlement: { groupId: number; fromId: number; toId: number };
};

export const useAppNavigation = () =>
  useNavigation<NativeStackNavigationProp<Routes>>();
