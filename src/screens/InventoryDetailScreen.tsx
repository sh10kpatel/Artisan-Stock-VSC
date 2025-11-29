// InventoryDetailScreen - View and manage a single inventory item

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';
import { GlowCard, GlowButton, LoadingSpinner } from '../components';
import { useAuthStore, useAppStore } from '../store';
import { getInventoryItem, deleteInventoryItem, getSupplier } from '../database';
import { InventoryItem, Supplier } from '../types';
import {
  formatNumber,
  formatDate,
  isLowStock,
  isExpiringSoon,
  isExpired,
  getDaysUntilExpiry,
} from '../utils/helpers';
import { deleteLocalImage } from '../utils/imageManager';

export const InventoryDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuthStore();
  const { loadInventory, loadDashboardData } = useAppStore();

  const [item, setItem] = useState<InventoryItem | null>(null);
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [loading, setLoading] = useState(true);

  const itemId = route.params?.itemId;

  // Load item data
  const loadItem = useCallback(async () => {
    if (!itemId) return;
    
    setLoading(true);
    try {
      const itemData = await getInventoryItem(itemId);
      setItem(itemData);
      
      if (itemData?.supplierId) {
        const supplierData = await getSupplier(itemData.supplierId);
        setSupplier(supplierData);
      }
    } catch (error) {
      console.error('Error loading item:', error);
      Alert.alert('Error', 'Failed to load item details');
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  // Reload on focus
  useFocusEffect(
    useCallback(() => {
      loadItem();
    }, [loadItem])
  );

  // Handle edit
  const handleEdit = () => {
    navigation.navigate('InventoryForm', { itemId: item?.id });
  };

  // Handle delete
  const handleDelete = () => {
    Alert.alert(
      'Delete Item',
      `Are you sure you want to delete "${item?.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (item?.imagePath) {
                await deleteLocalImage(item.imagePath);
              }
              await deleteInventoryItem(item!.id!);
              
              // Refresh data
              if (user?.id) {
                loadInventory(user.id);
                loadDashboardData(user.id);
              }
              
              navigation.goBack();
            } catch (error) {
              console.error('Error deleting item:', error);
              Alert.alert('Error', 'Failed to delete item');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return <LoadingSpinner message="Loading item..." />;
  }

  if (!item) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Item not found</Text>
      </View>
    );
  }

  const lowStock = isLowStock(item.qty, item.lowStockThreshold);
  const expiringSoon = isExpiringSoon(item.expiry);
  const expired = isExpired(item.expiry);
  const daysUntilExpiry = getDaysUntilExpiry(item.expiry);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Image */}
      <View style={styles.imageContainer}>
        {item.imagePath ? (
          <Image source={{ uri: item.imagePath }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="cube-outline" size={64} color={colors.textMuted} />
          </View>
        )}
      </View>

      {/* Name and Status */}
      <View style={styles.header}>
        <Text style={styles.name}>{item.name}</Text>
        <View style={styles.statusRow}>
          {expired && (
            <View style={[styles.badge, styles.badgeError]}>
              <Ionicons name="alert-circle" size={14} color={colors.error} />
              <Text style={[styles.badgeText, { color: colors.error }]}>Expired</Text>
            </View>
          )}
          {lowStock && (
            <View style={[styles.badge, styles.badgeWarning]}>
              <Ionicons name="alert" size={14} color={colors.warning} />
              <Text style={[styles.badgeText, { color: colors.warning }]}>Low Stock</Text>
            </View>
          )}
          {expiringSoon && !expired && (
            <View style={[styles.badge, styles.badgeWarning]}>
              <Ionicons name="time" size={14} color={colors.warning} />
              <Text style={[styles.badgeText, { color: colors.warning }]}>
                {daysUntilExpiry} days left
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Details Card */}
      <GlowCard style={styles.detailsCard}>
        <DetailRow
          icon="layers-outline"
          label="Quantity"
          value={`${formatNumber(item.qty)} ${item.unit}`}
        />
        
        {item.lowStockThreshold !== null && (
          <DetailRow
            icon="alert-circle-outline"
            label="Low Stock Alert"
            value={`Below ${formatNumber(item.lowStockThreshold)} ${item.unit}`}
          />
        )}
        
        {item.expiry && (
          <DetailRow
            icon="calendar-outline"
            label="Expiry Date"
            value={formatDate(item.expiry)}
            valueColor={expired ? colors.error : expiringSoon ? colors.warning : undefined}
          />
        )}
        
        {item.cost !== null && (
          <DetailRow
            icon="pricetag-outline"
            label="Cost per Unit"
            value={`₹${formatNumber(item.cost)}`}
          />
        )}
        
        {supplier && (
          <DetailRow
            icon="business-outline"
            label="Supplier"
            value={supplier.name}
          />
        )}
        
        <DetailRow
          icon="time-outline"
          label="Last Updated"
          value={formatDate(item.updatedAt)}
        />
      </GlowCard>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <GlowButton
          title="Edit Item"
          onPress={handleEdit}
          variant="primary"
          icon="create-outline"
          style={styles.actionButton}
        />
        <GlowButton
          title="Delete"
          onPress={handleDelete}
          variant="danger"
          icon="trash-outline"
          style={styles.actionButton}
        />
      </View>
    </ScrollView>
  );
};

// Detail Row Component
interface DetailRowProps {
  icon?: string;
  label: string;
  value: string;
  valueColor?: string;
}

const DetailRow: React.FC<DetailRowProps> = ({ icon, label, value, valueColor }) => (
  <View style={styles.detailRow}>
    <View style={styles.detailIcon}>
      <Ionicons name={icon as any} size={20} color={colors.purple} />
    </View>
    <View style={styles.detailContent}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, valueColor && { color: valueColor }]}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing.xxl,
  },
  imageContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  image: {
    width: 200,
    height: 200,
    borderRadius: borderRadius.lg,
  },
  imagePlaceholder: {
    width: 200,
    height: 200,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.purpleSmall,
  },
  header: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  name: {
    ...typography.h1,
    marginBottom: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  badgeError: {
    backgroundColor: colors.error + '20',
  },
  badgeWarning: {
    backgroundColor: colors.warning + '20',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailsCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailIcon: {
    width: 40,
    alignItems: 'center',
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  errorText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});

export default InventoryDetailScreen;
