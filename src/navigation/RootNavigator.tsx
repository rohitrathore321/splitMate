import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { palette } from '../components/ui';
import { HomeScreen } from '../features/dashboard';
import { ExpenseForm, ExpensesScreen } from '../features/expenses';
import {
  GroupDetails,
  GroupExpenseForm,
  GroupForm,
  GroupsScreen,
  SettlementForm,
} from '../features/groups';
import {
  LoanForm,
  PeopleScreen,
  PersonForm,
  PersonLedger,
  RepaymentForm,
} from '../features/udhaar';
import type { Routes, Tabs as TabRoutes } from './types';

const Tabs = createBottomTabNavigator<TabRoutes>();
const Stack = createNativeStackNavigator<Routes>();
function tabIcon(symbol: string) {
  return function TabIcon({ color }: { color: string }) {
    return <Text style={[styles.icon, { color }]}>{symbol}</Text>;
  };
}

const icons = {
  Home: tabIcon('⌂'),
  Expenses: tabIcon('₹'),
  Udhaar: tabIcon('↔'),
  Groups: tabIcon('◫'),
};
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: palette.canvas,
    primary: palette.accent,
    text: palette.ink,
    card: palette.white,
    border: palette.line,
  },
};

function MainTabs() {
  return (
    <SafeAreaView style={styles.shell} edges={['top', 'left', 'right']}>
      <Tabs.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: palette.accent,
          tabBarInactiveTintColor: palette.muted,
          tabBarLabelStyle: styles.label,
          tabBarIcon: icons[route.name],
        })}
      >
        <Tabs.Screen name="Home" component={HomeScreen} />
        <Tabs.Screen name="Expenses" component={ExpensesScreen} />
        <Tabs.Screen name="Udhaar" component={PeopleScreen} />
        <Tabs.Screen name="Groups" component={GroupsScreen} />
      </Tabs.Navigator>
    </SafeAreaView>
  );
}

export function RootNavigator() {
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator
        screenOptions={{
          headerBackButtonDisplayMode: 'minimal',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: palette.canvas },
          headerTintColor: palette.accent,
        }}
      >
        <Stack.Screen
          name="Main"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ExpenseForm"
          component={ExpenseForm}
          options={{ title: 'Personal expense' }}
        />
        <Stack.Screen
          name="NewPerson"
          component={PersonForm}
          options={{ title: 'Udhaar' }}
        />
        <Stack.Screen
          name="PersonLedger"
          component={PersonLedger}
          options={{ title: 'Udhaar' }}
        />
        <Stack.Screen
          name="LoanForm"
          component={LoanForm}
          options={{ title: 'Udhaar' }}
        />
        <Stack.Screen
          name="RepaymentForm"
          component={RepaymentForm}
          options={{ title: 'Udhaar' }}
        />
        <Stack.Screen
          name="GroupForm"
          component={GroupForm}
          options={{ title: 'Groups' }}
        />
        <Stack.Screen
          name="GroupDetails"
          component={GroupDetails}
          options={{ title: 'Groups' }}
        />
        <Stack.Screen
          name="GroupExpenseForm"
          component={GroupExpenseForm}
          options={{ title: 'Group expense' }}
        />
        <Stack.Screen
          name="Settlement"
          component={SettlementForm}
          options={{ title: 'Settle up' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: palette.canvas },
  label: { fontWeight: '700' },
  icon: { fontSize: 23, fontWeight: '700', lineHeight: 25 },
});
