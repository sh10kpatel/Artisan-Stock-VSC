// DashboardScreen - Main dashboard with stats and alerts

import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';
import { StatCard, GlowCard, ItemCard, LoadingSpinner } from '../components';
import { useAuthStore, useAppStore } from '../store';
import { formatDate } from '../utils/helpers';
import { Transaction, TransactionPayload } from '../types';

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const {
    stats,
    lowStockItems,
    expiringItems,
    recentTransactions,
    isLoadingStats,
    loadDashboardData,
  } = useAppStore();

  const [refreshing, setRefreshing] = React.useState(false);

  // Load data on mount
  useEffect(() => {
    if (user?.id) {
      loadDashboardData(user.id);
    }
  }, [user?.id]);

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    if (!user?.id) return;
    setRefreshing(true);
    await loadDashboardData(user.id);
    setRefreshing(false);
  }, [user?.id]);

  if (isLoadingStats && !refreshing) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.purple}
          colors={[colors.purple]}
        />
      }
    >
      {/* Welcome Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.userName}>
            {user?.displayName || user?.email?.split('@')[0] || 'User'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => navigation.navigate('More', { screen: 'Settings' })}
        >
          <Ionicons name="settings-outline" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard
          title="Total Items"
          value={stats.totalItems}
          icon="cube-outline"
          iconColor={colors.blue}
          onPress={() => navigation.navigate('Inventory')}
        />
        <StatCard
          title="Low Stock"
          value={stats.lowStockCount}
          icon="alert-circle-outline"
          iconColor={stats.lowStockCount > 0 ? colors.warning : colors.success}
          onPress={() => navigation.navigate('Inventory')}
        />
      </View>

      <View style={styles.statsGrid}>
        <StatCard
          title="Expiring Soon"
          value={stats.expiringCount}
          icon="time-outline"
          iconColor={stats.expiringCount > 0 ? colors.warning : colors.success}
          onPress={() => navigation.navigate('Inventory')}
        />
        <StatCard
          title="Recipes"
          value={stats.recipeCount}
          icon="restaurant-outline"
          iconColor={colors.purple}
          onPress={() => navigation.navigate('Recipes')}
        />
      </View>

      {/* Quick Actions */}
      <GlowCard style={styles.quickActionsCard}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionsRow}>
          <QuickAction
            icon="add-circle-outline"
            label="Add Item"
            onPress={() => navigation.navigate('Inventory', { screen: 'InventoryForm' })}
          />
          <QuickAction
            icon="restaurant-outline"
            label="New Recipe"
            onPress={() => navigation.navigate('Recipes', { screen: 'RecipeForm' })}
          />
          <QuickAction
            icon="construct-outline"
            label="Produce"
            onPress={() => navigation.navigate('Production')}
          />
          <QuickAction
            icon="cart-outline"
            label="Restock"
            onPress={() => navigation.navigate('More', { screen: 'Purchase' })}
          />
        </View>
      </GlowCard>

      {/* Low Stock Alerts */}
      {lowStockItems.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="alert-circle" size={20} color={colors.warning} />
            <Text style={styles.sectionTitle}>Low Stock Alerts</Text>
          </View>
          {lowStockItems.slice(0, 3).map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onPress={() => navigation.navigate('Inventory', { screen: 'InventoryDetail', params: { itemId: item.id } })}
            />
          ))}
          {lowStockItems.length > 3 && (
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => navigation.navigate('Inventory')}
            >
              <Text style={styles.viewAllText}>View all {lowStockItems.length} items</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.purple} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Expiring Soon */}
      {expiringItems.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="time" size={20} color={colors.warning} />
            <Text style={styles.sectionTitle}>Expiring Soon</Text>
          </View>
          {expiringItems.slice(0, 3).map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onPress={() => navigation.navigate('Inventory', { screen: 'InventoryDetail', params: { itemId: item.id } })}
            />
          ))}
          {expiringItems.length > 3 && (
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => navigation.navigate('Inventory')}
            >
              <Text style={styles.viewAllText}>View all {expiringItems.length} items</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.purple} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Recent Activity */}
      {recentTransactions.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.sectionTitle}>Recent Activity</Text>
          </View>
          <GlowCard>
            {recentTransactions.slice(0, 5).map((transaction, index) => (
              <TransactionItem
                key={transaction.id}
                transaction={transaction}
                isLast={index === Math.min(recentTransactions.length - 1, 4)}
              />
            ))}
          </GlowCard>
        </View>
      )}

      {/* Empty State */}
      {stats.totalItems === 0 && (
        <GlowCard style={styles.emptyCard}>
          <Ionicons name="rocket-outline" size={48} color={colors.purple} />
          <Text style={styles.emptyTitle}>Get Started!</Text>
          <Text style={styles.emptyText}>
            Add your first inventory item to start tracking your stock.
          </Text>
        </GlowCard>
      )}
    </ScrollView>
  );
};

// Quick Action Button
interface QuickActionProps {
  icon?: string;
  label: string;
  onPress: () => void;
}

const QuickAction: React.FC<QuickActionProps> = ({ icon, label, onPress }) => (
  <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.quickActionIcon}>
      <Ionicons name={icon as any} size={24} color={colors.blue} />
    </View>
    <Text style={styles.quickActionLabel}>{label}</Text>
  </TouchableOpacity>
);

// Transaction Item
interface TransactionItemProps {
  transaction: Transaction;
  isLast: boolean;
}

const TransactionItem: React.FC<TransactionItemProps> = ({ transaction, isLast }) => {
  let payload: TransactionPayload = {};
  try {
    payload = JSON.parse(transaction.payload);
  } catch {}

  const getIcon = (): string => {
    switch (transaction.type) {
      case 'PRODUCTION':
        return 'construct';
      case 'PURCHASE':
        return 'cart';
      case 'SALE':
        return 'cash';
      case 'ADJUSTMENT':
        return 'create';
      default:
        return 'document';
    }
  };

  const getDescription = (): string => {
    switch (transaction.type) {
      case 'PRODUCTION':
        return `Produced ${payload.quantityProduced || 0}x ${payload.recipeName || 'item'}`;
      case 'PURCHASE':
        return `Restocked ${payload.quantityPurchased || 0} ${payload.itemName || 'item'}`;
      case 'ADJUSTMENT':
        return `Adjusted ${payload.itemName || 'item'}: ${payload.reason || ''}`;
      default:
        return transaction.type;
    }
  };

  const getColor = (): string => {
    switch (transaction.type) {
      case 'PRODUCTION':
        return colors.purple;
      case 'PURCHASE':
        return colors.success;
      case 'ADJUSTMENT':
        return colors.warning;
      default:
        return colors.textSecondary;
    }
  };

  return (
    <View style={[styles.transactionItem, !isLast && styles.transactionBorder]}>
      <View style={[styles.transactionIcon, { backgroundColor: getColor() + '20' }]}>
        <Ionicons name={getIcon() as any} size={16} color={getColor()} />
      </View>
      <View style={styles.transactionContent}>
        <Text style={styles.transactionText} numberOfLines={1}>
          {getDescription()}
        </Text>
        <Text style={styles.transactionTime}>
          {formatDate(new Date(transaction.timestamp).toISOString())}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    paddingTop: spacing.lg,
  },
  greeting: {
    ...typography.bodySmall,
  },
  userName: {
    ...typography.h2,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  quickActionsCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.md,
  },
  quickAction: {
    alignItems: 'center',
    width: 70,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.blue + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  quickActionLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    fontSize: 16,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  viewAllText: {
    color: colors.purple,
    fontSize: 14,
    fontWeight: '500',
  },
  emptyCard: {
    marginHorizontal: spacing.md,
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyTitle: {
    ...typography.h3,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.bodySmall,
    textAlign: 'center',
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  transactionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  transactionContent: {
    flex: 1,
  },
  transactionText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  transactionTime: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
});

export default DashboardScreen;
