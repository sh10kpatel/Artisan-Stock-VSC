// SupplierCard - Supplier card component

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing, shadows } from '../theme';
import { Supplier } from '../types';

interface SupplierCardProps {
  supplier: Supplier;
  onPress: () => void;
}

export const SupplierCard: React.FC<SupplierCardProps> = ({ supplier, onPress }) => {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Ionicons name="business-outline" size={28} color={colors.purple} />
      </View>
      
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>{supplier.name}</Text>
        
        <View style={styles.detailsRow}>
          {supplier.phone && (
            <View style={styles.detail}>
              <Ionicons name="call-outline" size={14} color={colors.textMuted} />
              <Text style={styles.detailText} numberOfLines={1}>{supplier.phone}</Text>
            </View>
          )}
          
          {supplier.email && (
            <View style={styles.detail}>
              <Ionicons name="mail-outline" size={14} color={colors.textMuted} />
              <Text style={styles.detailText} numberOfLines={1}>{supplier.email}</Text>
            </View>
          )}
        </View>
        
        {supplier.notes && (
          <Text style={styles.notes} numberOfLines={1}>{supplier.notes}</Text>
        )}
      </View>
      
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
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
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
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
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 13,
    color: colors.textMuted,
    maxWidth: 120,
  },
  notes: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    fontStyle: 'italic',
  },
});

export default SupplierCard;
