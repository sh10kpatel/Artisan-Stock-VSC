// App.tsx - Main entry point for ArtisanStock

import React, { useEffect, useState } from 'react';
import { StatusBar, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Font from 'expo-font';

import { AppNavigator } from './src/navigation';
import { initDatabase } from './src/database';
import { useAuthStore } from './src/store';
import { colors, typography } from './src/theme';

// Loading screen component - without icons to avoid font issues
const LoadingScreen: React.FC<{ message?: string }> = ({ message = 'Loading...' }) => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color={colors.purple} />
    <Text style={styles.loadingText}>{message}</Text>
    <Text style={styles.brandText}>ArtisanStock</Text>
  </View>
);

// Main App component
export default function App() {
  const [isDbReady, setIsDbReady] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const { isLoading, initialize } = useAuthStore();

  // Load fonts first before anything else
  useEffect(() => {
    const loadFonts = async () => {
      try {
        // Load Ionicons font directly
        await Font.loadAsync({
          'Ionicons': require('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf'),
        });
        setFontsLoaded(true);
      } catch (error) {
        console.error('Error loading fonts:', error);
        // Continue even if fonts fail to load - icons might not render correctly
        setFontsLoaded(true);
      }
    };
    loadFonts();
  }, []);

  // Initialize database and auth on app start
  useEffect(() => {
    const initApp = async () => {
      try {
        // Initialize SQLite database
        await initDatabase();
        setIsDbReady(true);
        
        // Initialize auth state (checks for persisted session)
        await initialize();
      } catch (error: any) {
        console.error('Error initializing app:', error);
        setDbError(error.message || 'Failed to initialize database');
      }
    };

    initApp();
  }, [initialize]);

  // Show error screen if database failed to initialize
  if (dbError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Initialization Error</Text>
        <Text style={styles.errorMessage}>{dbError}</Text>
        <Text style={styles.errorHint}>Please restart the app or reinstall if the problem persists.</Text>
      </View>
    );
  }

  // Show loading while database or auth is initializing
  if (!isDbReady || isLoading || !fontsLoaded) {
    return (
      <LoadingScreen message={!fontsLoaded ? 'Loading fonts...' : !isDbReady ? 'Setting up database...' : 'Loading...'} />
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <StatusBar
          barStyle="light-content"
          backgroundColor={colors.background}
          translucent={false}
        />
        <NavigationContainer
          theme={{
            dark: true,
            colors: {
              primary: colors.purple,
              background: colors.background,
              card: colors.card,
              text: colors.textPrimary,
              border: colors.border,
              notification: colors.error,
            },
            fonts: {
              regular: {
                fontFamily: 'System',
                fontWeight: '400',
              },
              medium: {
                fontFamily: 'System',
                fontWeight: '500',
              },
              bold: {
                fontFamily: 'System',
                fontWeight: '700',
              },
              heavy: {
                fontFamily: 'System',
                fontWeight: '900',
              },
            },
          }}
        >
          <AppNavigator />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 16,
    marginTop: 16,
  },
  brandText: {
    color: colors.purple,
    fontSize: 24,
    fontWeight: '700',
    position: 'absolute',
    bottom: 48,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    ...typography.h1,
    color: colors.error,
    marginBottom: 16,
  },
  errorMessage: {
    color: colors.textPrimary,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  errorHint: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
});
