// LoginScreen - Google Sign-In screen

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import { colors, spacing, typography, borderRadius } from '../theme';
import { GlowButton } from '../components';
import { useAuthStore } from '../store';
import { useGoogleAuth } from '../services/auth';

export const LoginScreen: React.FC = () => {
  const { signInWithGoogle, signInDemo, isLoading, error, clearError } = useAuthStore();
  const { request, response, promptAsync } = useGoogleAuth();
  const [isOnline, setIsOnline] = useState(true);
  const [checkingNetwork, setCheckingNetwork] = useState(true);
  const [demoLoading, setDemoLoading] = useState(false);

  // Check network status
  useEffect(() => {
    const checkNetwork = async () => {
      const state = await NetInfo.fetch();
      setIsOnline(state.isConnected ?? false);
      setCheckingNetwork(false);
    };
    
    checkNetwork();
    
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(state.isConnected ?? false);
    });
    
    return () => unsubscribe();
  }, []);

  // Handle Google auth response
  useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      if (id_token) {
        signInWithGoogle(id_token).catch((err) => {
          Alert.alert('Sign In Failed', err.message || 'Could not sign in with Google');
        });
      }
    }
  }, [response]);

  // Show error alert
  useEffect(() => {
    if (error) {
      Alert.alert('Error', error, [{ text: 'OK', onPress: clearError }]);
    }
  }, [error]);

  const handleGoogleSignIn = async () => {
    if (!isOnline) {
      Alert.alert(
        'No Internet Connection',
        'Internet is required to sign in. Please check your connection and try again.'
      );
      return;
    }
    
    if (!request) {
      Alert.alert('Error', 'Google Sign-In is not configured properly');
      return;
    }
    
    await promptAsync();
  };

  const handleDemoSignIn = async () => {
    setDemoLoading(true);
    try {
      await signInDemo();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to sign in');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1a0a2e', '#000000', '#0a0a1a']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          {/* Logo / App Icon */}
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="cube" size={64} color={colors.purple} />
            </View>
          </View>
          
          {/* App Title */}
          <Text style={styles.title}>ArtisanStock</Text>
          <Text style={styles.subtitle}>
            Smart inventory management{'\n'}for your business
          </Text>
          
          {/* Network Status */}
          {!checkingNetwork && !isOnline && (
            <View style={styles.offlineContainer}>
              <Ionicons name="cloud-offline" size={24} color={colors.warning} />
              <Text style={styles.offlineText}>
                Internet required to sign in
              </Text>
            </View>
          )}
          
          {/* Sign In Button */}
          <View style={styles.buttonContainer}>
            <GlowButton
              title="Sign in with Google"
              onPress={handleGoogleSignIn}
              variant="primary"
              size="large"
              icon="logo-google"
              disabled={!isOnline || isLoading || checkingNetwork}
              loading={isLoading}
              style={styles.googleButton}
            />
            
            <Text style={styles.orText}>— or —</Text>
            
            <GlowButton
              title="Continue as Demo User"
              onPress={handleDemoSignIn}
              variant="ghost"
              size="medium"
              icon="person-outline"
              disabled={isLoading || demoLoading}
              loading={demoLoading}
              style={styles.demoButton}
            />
          </View>
          
          {/* Features List */}
          <View style={styles.featuresContainer}>
            <FeatureItem icon="cube-outline" text="Track inventory easily" />
            <FeatureItem icon="restaurant-outline" text="Manage recipes & production" />
            <FeatureItem icon="alert-circle-outline" text="Get low stock alerts" />
            <FeatureItem icon="time-outline" text="Monitor expiry dates" />
          </View>
        </View>
        
        {/* Footer */}
        <Text style={styles.footer}>
          Works offline after sign in
        </Text>
      </LinearGradient>
    </View>
  );
};

interface FeatureItemProps {
  icon?: string;
  text: string;
}

const FeatureItem: React.FC<FeatureItemProps> = ({ icon, text }) => (
  <View style={styles.featureItem}>
    <Ionicons name={icon as any} size={20} color={colors.purple} />
    <Text style={styles.featureText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  logoContainer: {
    marginBottom: spacing.lg,
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.purple,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 2,
    borderColor: colors.purple + '40',
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  offlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warning + '20',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  offlineText: {
    color: colors.warning,
    fontSize: 14,
    fontWeight: '500',
  },
  buttonContainer: {
    width: '100%',
    marginBottom: spacing.xl,
  },
  googleButton: {
    width: '100%',
  },
  featuresContainer: {
    width: '100%',
    marginTop: spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  featureText: {
    color: colors.textSecondary,
    fontSize: 15,
  },
  footer: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    paddingBottom: spacing.xl,
  },
  orText: {
    color: colors.textMuted,
    marginVertical: spacing.md,
    fontSize: 14,
  },
  demoButton: {
    marginTop: spacing.sm,
  },
});

export default LoginScreen;
