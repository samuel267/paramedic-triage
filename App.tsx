import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { Provider, useDispatch } from 'react-redux';
import { store, AppDispatch } from './src/store';
import { COLORS } from './src/theme/colors';
import { TriageFormScreen } from './src/screens/TriageFormScreen';
import { useNetworkSync } from './src/hooks/useNetworkSync';
import { DatabaseService } from './src/services/DatabaseService';
import { loadRecords } from './src/store/triageSlice';

function AppContent() {
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    // Initialize SQLite database on first launch
    DatabaseService.initDB().then(() => {
      // Load any existing records into Redux state
      dispatch(loadRecords());
    });
  }, []);

  // Attach network listener — this is the offline→online sync trigger
  useNetworkSync();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" backgroundColor={COLORS.background} />
      <TriageFormScreen />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
