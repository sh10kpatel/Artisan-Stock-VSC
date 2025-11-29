// ItemCard - Inventory item card component

import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing, shadows } from '../theme';
import { InventoryItem } from '../types';
import { formatNumber, formatDate, isLowStock, isExpiringSoon, isExpired, getDaysUntilExpiry } from '../utils/helpers';

interface ItemCardProps {
  item: InventoryItem;
  onPress: () => void;
}

export const ItemCard: React.FC<ItemCardProps> = ({ item, onPress }) => {
  const lowStock = isLowStock(item.qty, item.lowStockThreshold);
  const expiringSoon = isExpiringSoon(item.expiry);
  const expired = isExpired(item.expiry);
  const daysUntilExpiry = getDaysUntilExpiry(item.expiry);

  const getStatusBadge = () => {
    if (expired) {
      return { color: colors.error, label: 'Expired', icon: 'alert-circle' as const };
    }
    if (lowStock) {
      return { color: colors.warning, label: 'Low Stock', icon: 'alert' as const };
    }
    if (expiringSoon) {
      return { color: colors.warning, label: `${daysUntilExpiry}d left`, icon: 'time' as const };
    }
    return null;
  };

  const statusBadge = getStatusBadge();

  return (
    <TouchableOpacity
      style={[styles.container, statusBadge && { borderColor: statusBadge.color }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.imageContainer}>
        {item.imagePath ? (
          <Image source={{ uri: item.imagePath }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="cube-outline" size={32} color={colors.textMuted} />
          </View>
        )}
      </View>
      
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        
        <View style={styles.detailsRow}>
          <Text style={styles.quantity}>
            {formatNumber(item.qty)} {item.unit}
          </Text>
          {item.cost && (
            <Text style={styles.cost}>₹{formatNumber(item.cost)}/unit</Text>
          )}
        </View>
        
        {item.expiry && (
          <Text style={[styles.expiry, expired && styles.expiredText]}>
            Exp: {formatDate(item.expiry)}
          </Text>
        )}
      </View>
      
      <View style={styles.rightSection}>
        {statusBadge && (
          <View style={[styles.badge, { backgroundColor: statusBadge.color + '20' }]}>
            <Ionicons name={statusBadge.icon} size={12} color={statusBadge.color} />
            <Text style={[styles.badgeText, { color: statusBadge.color }]}>
              {statusBadge.label}
            </Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.purpleSmall,
  },
  imageContainer: {
    marginRight: spacing.md,
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.sm,
  },
  imagePlaceholder: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  quantity: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  cost: {
    fontSize: 12,
    color: colors.textMuted,
  },
  expiry: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  expiredText: {
    color: colors.error,
  },
  rightSection: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
});

export default ItemCard;
