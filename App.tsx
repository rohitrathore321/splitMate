import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LedgerProvider } from './src/database/LedgerProvider';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <LedgerProvider>
        <RootNavigator />
      </LedgerProvider>
    </SafeAreaProvider>
  );
}
