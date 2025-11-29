// SettingsScreen - User info and app settings

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../theme';
import { GlowCard, GlowButton } from '../components';
import { useAuthStore } from '../store';

interface SettingRowProps {
  icon?: string;
  title: string;
  value?: string;
  onPress?: () => void;
}

const SettingRow: React.FC<SettingRowProps> = ({ icon, title, value, onPress }) => (
  <GlowCard
    style={styles.settingRow}
    onPress={onPress}
    disabled={!onPress}
  >
    <Ionicons name={icon as any} size={24} color={colors.purple} />
    <View style={styles.settingInfo}>
      <Text style={styles.settingTitle}>{title}</Text>
      {value && <Text style={styles.settingValue}>{value}</Text>}
    </View>
    {onPress && (
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    )}
  </GlowCard>
);

export const SettingsScreen: React.FC = () => {
  const { user, signOut, isLoading } = useAuthStore();
  const [signingOut, setSigningOut] = useState(false);

  // Handle sign out
  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out? Your data will be saved locally.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            setSigningOut(true);
            try {
              await signOut();
            } catch (error) {
              console.error('Error signing out:', error);
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            } finally {
              setSigningOut(false);
            }
          },
        },
      ]
    );
  };

  // Handle clear data (placeholder)
  const handleClearData = () => {
    Alert.alert(
      'Clear Local Data',
      'This will delete all your local data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: () => {
            // TODO: Implement data clearing
            Alert.alert('Coming Soon', 'This feature will be available in a future update.');
          },
        },
      ]
    );
  };

  // Handle export data (placeholder)
  const handleExportData = () => {
    Alert.alert('Coming Soon', 'Data export feature will be available in a future update.');
  };

  // Handle support link
  const handleSupport = () => {
    Linking.openURL('mailto:support@artisanstock.app?subject=ArtisanStock Support');
  };

  // Handle privacy policy
  const handlePrivacy = () => {
    Alert.alert('Privacy Policy', 'Your data is stored locally on your device. We do not collect or share any personal information.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* User Profile */}
      <GlowCard style={styles.profileCard}>
        <View style={styles.profileHeader}>
          {user?.photoURL ? (
            <Image source={{ uri: user.photoURL }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={40} color={colors.textMuted} />
            </View>
          )}
          <View style={styles.profileInfo}>
            <Text style={styles.userName}>{user?.displayName || 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'No email'}</Text>
          </View>
        </View>
      </GlowCard>

      {/* Account Section */}
      <Text style={styles.sectionTitle}>Account</Text>
      
      <SettingRow
        icon="person-outline"
        title="User ID"
        value={user?.id ? `${user.id.substring(0, 8)}...` : 'N/A'}
      />
      
      <SettingRow
        icon="log-out-outline"
        title="Sign Out"
        onPress={handleSignOut}
      />

      {/* Data Section */}
      <Text style={styles.sectionTitle}>Data</Text>
      
      <SettingRow
        icon="cloud-download-outline"
        title="Export Data"
        value="Export to CSV/JSON"
        onPress={handleExportData}
      />
      
      <SettingRow
        icon="trash-outline"
        title="Clear Local Data"
        value="Delete all local data"
        onPress={handleClearData}
      />

      {/* About Section */}
      <Text style={styles.sectionTitle}>About</Text>
      
      <SettingRow
        icon="information-circle-outline"
        title="Version"
        value="1.0.0"
      />
      
      <SettingRow
        icon="shield-checkmark-outline"
        title="Privacy Policy"
        onPress={handlePrivacy}
      />
      
      <SettingRow
        icon="help-circle-outline"
        title="Support"
        onPress={handleSupport}
      />

      {/* Sign Out Button */}
      <View style={styles.buttonContainer}>
        <GlowButton
          title={signingOut ? 'Signing Out...' : 'Sign Out'}
          onPress={handleSignOut}
          variant="secondary"
          size="large"
          icon="log-out-outline"
          disabled={signingOut}
          loading={signingOut}
        />
      </View>

      {/* App Info */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>ArtisanStock</Text>
        <Text style={styles.footerSubtext}>Inventory Management for Small Business</Text>
        <Text style={styles.footerVersion}>v1.0.0 • Made with ❤️</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  profileCard: {
    marginBottom: spacing.lg,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: colors.purple,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  profileInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  userName: {
    ...typography.h2,
    fontSize: 18,
    marginBottom: 4,
  },
  userEmail: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  sectionTitle: {
    ...typography.h3,
    fontSize: 14,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingVertical: spacing.xs,
  },
  settingInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  settingTitle: {
    color: colors.textPrimary,
    fontSize: 16,
  },
  settingValue: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  buttonContainer: {
    marginTop: spacing.xl,
  },
  footer: {
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    color: colors.purple,
    fontSize: 18,
    fontWeight: '700',
  },
  footerSubtext: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  footerVersion: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: spacing.sm,
  },
});

export default SettingsScreen;
