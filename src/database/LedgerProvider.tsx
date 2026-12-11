import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button, palette } from '../components/ui';
import type { Data } from '../types';
import { readData, writeData, type Statement } from './client';

const LedgerContext = createContext<{
  data: Data;
  save: (statements: Statement[]) => Promise<void>;
} | null>(null);

export function LedgerProvider({ children }: React.PropsWithChildren) {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState(false);
  const pending = useRef(false);

  async function load() {
    setError(false);
    try {
      setData(await readData());
    } catch {
      setError(true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function save(statements: Statement[]) {
    if (pending.current)
      throw new Error('A change is still being saved. Please try again.');
    pending.current = true;
    try {
      await writeData(statements);
      try {
        setData(await readData());
      } catch {
        setData(undefined);
        setError(true);
      }
    } finally {
      pending.current = false;
    }
  }

  if (!data) {
    return (
      <View style={styles.loading}>
        {error ? (
          <>
            <Text style={styles.error}>Couldn't open your local ledger.</Text>
            <Button label="Try again" onPress={load} />
          </>
        ) : (
          <ActivityIndicator color={palette.accent} size="large" />
        )}
      </View>
    );
  }
  return (
    <LedgerContext.Provider value={{ data, save }}>
      {children}
    </LedgerContext.Provider>
  );
}

export function useLedger() {
  const context = useContext(LedgerContext);
  if (!context) throw new Error('Ledger is unavailable.');
  return context;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 16,
    backgroundColor: palette.canvas,
  },
  error: { color: palette.ink, fontSize: 17 },
});
