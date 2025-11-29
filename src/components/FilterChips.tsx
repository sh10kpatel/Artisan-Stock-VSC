// FilterChips - Filter toggle chips for inventory list

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../theme';
import { InventoryFilter } from '../types';

interface FilterOption {
  key: InventoryFilter;
  label: string;
  icon?: string;
}

const FILTER_OPTIONS: FilterOption[] = [
  { key: 'all', label: 'All Items', icon: 'grid-outline' },
  { key: 'low-stock', label: 'Low Stock', icon: 'alert-circle-outline' },
  { key: 'expiring', label: 'Expiring', icon: 'time-outline' },
];

interface FilterChipsProps {
  selected: InventoryFilter;
  onSelect: (filter: InventoryFilter) => void;
}

export const FilterChips: React.FC<FilterChipsProps> = ({ selected, onSelect }) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {FILTER_OPTIONS.map((option) => {
        const isSelected = selected === option.key;
        return (
          <TouchableOpacity
            key={option.key}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onSelect(option.key)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={option.icon as any}
              size={16}
              color={isSelected ? colors.textPrimary : colors.textSecondary}
              style={styles.icon}
            />
            <Text style={[styles.label, isSelected && styles.labelSelected]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 0,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  chipSelected: {
    backgroundColor: colors.purple,
    borderColor: colors.purple,
  },
  icon: {
    marginRight: spacing.xs,
  },
  label: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  labelSelected: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
});

export default FilterChips;
