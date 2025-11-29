// PurchaseScreen - Record purchases to restock inventory

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, commonStyles } from '../theme';
import { GlowCard, GlowButton, LoadingSpinner, EmptyState } from '../components';
import { useAuthStore, useAppStore } from '../store';
import {
  getInventoryItems,
  getSuppliers,
  executePurchase,
} from '../database';
import { InventoryItem, Supplier } from '../types';
import { formatNumber, roundToTwo } from '../utils/helpers';

export const PurchaseScreen: React.FC = () => {
  const { user } = useAuthStore();
  const { loadInventory, loadDashboardData } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Data
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  
  // Form state
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState('');
  const [costPerUnit, setCostPerUnit] = useState('');
  const [notes, setNotes] = useState('');
  
  // Pickers visibility
  const [showItemPicker, setShowItemPicker] = useState(false);
  const [showSupplierPicker, setShowSupplierPicker] = useState(false);

  // Load data
  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
          const [itemsData, suppliersData] = await Promise.all([
            getInventoryItems(user.id),
            getSuppliers(user.id),
          ]);
          setItems(itemsData);
          setSuppliers(suppliersData);
        } catch (error) {
          console.error('Error loading data:', error);
        } finally {
          setLoading(false);
        }
      };
      load();
    }, [user?.id])
  );

  // Calculate total cost
  const totalCost = roundToTwo(
    (parseFloat(quantity) || 0) * (parseFloat(costPerUnit) || 0)
  );

  // Handle purchase
  const handlePurchase = async () => {
    if (!selectedItemId || !user?.id) {
      Alert.alert('Error', 'Please select an item');
      return;
    }
    
    const qty = parseFloat(quantity);
    if (!qty || qty <= 0) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }
    
    const cost = parseFloat(costPerUnit);
    if (cost === undefined || cost < 0) {
      Alert.alert('Error', 'Please enter a valid cost per unit');
      return;
    }
    
    const selectedItem = items.find((i) => i.id === selectedItemId);
    const selectedSupplier = suppliers.find((s) => s.id === selectedSupplierId);
    
    Alert.alert(
      'Confirm Purchase',
      `Purchase ${formatNumber(qty)} ${selectedItem?.unit || 'units'} of ${selectedItem?.name}?\n\nTotal Cost: ₹${formatNumber(totalCost)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setSaving(true);
            try {
              await executePurchase(
                user.id,
                selectedItemId,
                qty,
                cost,
                selectedSupplierId || undefined,
                notes.trim() || undefined
              );
              
              // Refresh data
              loadInventory(user.id);
              loadDashboardData(user.id);
              
              // Reset form
              setSelectedItemId(null);
              setSelectedSupplierId(null);
              setQuantity('');
              setCostPerUnit('');
              setNotes('');
              
              Alert.alert(
                'Purchase Recorded',
                `Added ${formatNumber(qty)} ${selectedItem?.unit || 'units'} of ${selectedItem?.name} to inventory`,
                [{ text: 'OK' }]
              );
            } catch (error: any) {
              console.error('Error recording purchase:', error);
              Alert.alert('Error', error.message || 'Failed to record purchase');
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const selectedItem = items.find((i) => i.id === selectedItemId);
  const selectedSupplier = suppliers.find((s) => s.id === selectedSupplierId);

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="cube-outline"
          title="No Items"
          message="Add inventory items first to record purchases"
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Item Selector */}
      <GlowCard style={styles.card}>
        <Text style={styles.label}>Select Item *</Text>
        <TouchableOpacity
          style={styles.pickerButton}
          onPress={() => {
            setShowItemPicker(!showItemPicker);
            setShowSupplierPicker(false);
          }}
        >
          <Text style={[styles.pickerButtonText, !selectedItem && styles.placeholderText]}>
            {selectedItem?.name || 'Choose an item'}
          </Text>
          <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
        
        {showItemPicker && (
          <View style={styles.pickerList}>
            {items.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.pickerItem,
                  selectedItemId === item.id && styles.pickerItemSelected,
                ]}
                onPress={() => {
                  setSelectedItemId(item.id!);
                  setShowItemPicker(false);
                  // Pre-fill cost from item's cost
                  if (item.cost) {
                    setCostPerUnit(item.cost.toString());
                  }
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    selectedItemId === item.id && styles.pickerItemTextSelected,
                  ]}
                >
                  {item.name}
                </Text>
                <Text style={styles.pickerItemSubtext}>
                  Stock: {formatNumber(item.qty)} {item.unit}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </GlowCard>

      {/* Quantity */}
      <GlowCard style={styles.card}>
        <Text style={styles.label}>
          Quantity {selectedItem?.unit ? `(${selectedItem.unit})` : ''} *
        </Text>
        <TextInput
          style={styles.input}
          value={quantity}
          onChangeText={setQuantity}
          placeholder="Enter quantity"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />
      </GlowCard>

      {/* Cost Per Unit */}
      <GlowCard style={styles.card}>
        <Text style={styles.label}>Cost Per Unit (₹) *</Text>
        <TextInput
          style={styles.input}
          value={costPerUnit}
          onChangeText={setCostPerUnit}
          placeholder="Enter cost per unit"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />
        {totalCost > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Cost:</Text>
            <Text style={styles.totalValue}>₹{formatNumber(totalCost)}</Text>
          </View>
        )}
      </GlowCard>

      {/* Supplier Selector */}
      <GlowCard style={styles.card}>
        <Text style={styles.label}>Supplier (Optional)</Text>
        <TouchableOpacity
          style={styles.pickerButton}
          onPress={() => {
            setShowSupplierPicker(!showSupplierPicker);
            setShowItemPicker(false);
          }}
        >
          <Text style={[styles.pickerButtonText, !selectedSupplier && styles.placeholderText]}>
            {selectedSupplier?.name || 'Select a supplier'}
          </Text>
          <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
        
        {showSupplierPicker && (
          <View style={styles.pickerList}>
            <TouchableOpacity
              style={[
                styles.pickerItem,
                !selectedSupplierId && styles.pickerItemSelected,
              ]}
              onPress={() => {
                setSelectedSupplierId(null);
                setShowSupplierPicker(false);
              }}
            >
              <Text
                style={[
                  styles.pickerItemText,
                  !selectedSupplierId && styles.pickerItemTextSelected,
                ]}
              >
                No Supplier
              </Text>
            </TouchableOpacity>
            {suppliers.map((supplier) => (
              <TouchableOpacity
                key={supplier.id}
                style={[
                  styles.pickerItem,
                  selectedSupplierId === supplier.id && styles.pickerItemSelected,
                ]}
                onPress={() => {
                  setSelectedSupplierId(supplier.id!);
                  setShowSupplierPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    selectedSupplierId === supplier.id && styles.pickerItemTextSelected,
                  ]}
                >
                  {supplier.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </GlowCard>

      {/* Notes */}
      <GlowCard style={styles.card}>
        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Purchase notes..."
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </GlowCard>

      {/* Record Button */}
      <View style={styles.buttonContainer}>
        <GlowButton
          title={saving ? 'Recording...' : 'Record Purchase'}
          onPress={handlePurchase}
          variant="primary"
          size="large"
          icon="cart"
          disabled={!selectedItemId || !quantity || saving}
          loading={saving}
        />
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
  card: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  input: {
    ...commonStyles.input,
    marginBottom: 0,
  },
  textArea: {
    minHeight: 80,
    paddingTop: spacing.md,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...commonStyles.input,
    marginBottom: 0,
  },
  pickerButtonText: {
    color: colors.textPrimary,
    fontSize: 16,
    flex: 1,
  },
  placeholderText: {
    color: colors.textMuted,
  },
  pickerList: {
    marginTop: spacing.sm,
    backgroundColor: colors.cardLight,
    borderRadius: borderRadius.sm,
    maxHeight: 200,
  },
  pickerItem: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerItemSelected: {
    backgroundColor: colors.purple + '30',
  },
  pickerItemText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  pickerItemTextSelected: {
    color: colors.purple,
    fontWeight: '600',
  },
  pickerItemSubtext: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  totalValue: {
    color: colors.success,
    fontSize: 16,
    fontWeight: '600',
  },
  buttonContainer: {
    marginTop: spacing.lg,
  },
});

export default PurchaseScreen;
