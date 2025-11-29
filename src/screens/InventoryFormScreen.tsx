// InventoryFormScreen - Add/Edit inventory item form

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, typography, borderRadius, commonStyles } from '../theme';
import { GlowCard, GlowButton, LoadingSpinner } from '../components';
import { useAuthStore, useAppStore } from '../store';
import {
  getInventoryItem,
  addInventoryItem,
  updateInventoryItem,
  getSuppliers,
} from '../database';
import { InventoryItem, Supplier } from '../types';
import { UNIT_OPTIONS, formatDateForInput } from '../utils/helpers';
import { pickImage, deleteLocalImage } from '../utils/imageManager';

export const InventoryFormScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuthStore();
  const { loadInventory, loadDashboardData } = useAppStore();

  const itemId = route.params?.itemId;
  const isEditing = !!itemId;

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  
  // Form state
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [lowStockThreshold, setLowStockThreshold] = useState('');
  const [expiry, setExpiry] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [cost, setCost] = useState('');
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [showSupplierPicker, setShowSupplierPicker] = useState(false);
  
  const [originalImagePath, setOriginalImagePath] = useState<string | null>(null);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      if (!user?.id) return;
      
      // Load suppliers
      const suppliersData = await getSuppliers(user.id);
      setSuppliers(suppliersData);
      
      // Load item if editing
      if (itemId) {
        try {
          const item = await getInventoryItem(itemId);
          if (item) {
            setName(item.name);
            setQty(item.qty.toString());
            setUnit(item.unit);
            setLowStockThreshold(item.lowStockThreshold?.toString() || '');
            setExpiry(item.expiry ? new Date(item.expiry) : null);
            setImagePath(item.imagePath);
            setOriginalImagePath(item.imagePath);
            setSupplierId(item.supplierId);
            setCost(item.cost?.toString() || '');
          }
        } catch (error) {
          console.error('Error loading item:', error);
          Alert.alert('Error', 'Failed to load item');
        }
      }
      
      setLoading(false);
    };
    
    loadData();
  }, [itemId, user?.id]);

  // Update navigation title
  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Item' : 'Add Item',
    });
  }, [isEditing, navigation]);

  // Handle image pick
  const handlePickImage = async () => {
    const uri = await pickImage();
    if (uri) {
      // Delete old image if different
      if (imagePath && imagePath !== originalImagePath) {
        await deleteLocalImage(imagePath);
      }
      setImagePath(uri);
    }
  };

  // Handle remove image
  const handleRemoveImage = () => {
    Alert.alert('Remove Image', 'Are you sure you want to remove this image?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => setImagePath(null),
      },
    ]);
  };

  // Handle date change
  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setExpiry(selectedDate);
    }
  };

  // Validate form
  const validateForm = (): boolean => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter an item name');
      return false;
    }
    if (!qty || parseFloat(qty) < 0) {
      Alert.alert('Validation Error', 'Please enter a valid quantity');
      return false;
    }
    return true;
  };

  // Handle save
  const handleSave = async () => {
    if (!validateForm() || !user?.id) return;
    
    setSaving(true);
    try {
      const itemData = {
        name: name.trim(),
        qty: parseFloat(qty) || 0,
        unit,
        lowStockThreshold: lowStockThreshold ? parseFloat(lowStockThreshold) : null,
        expiry: expiry ? expiry.toISOString() : null,
        imagePath,
        supplierId,
        cost: cost ? parseFloat(cost) : null,
      };
      
      if (isEditing) {
        // Delete old image if changed
        if (originalImagePath && originalImagePath !== imagePath) {
          await deleteLocalImage(originalImagePath);
        }
        await updateInventoryItem(itemId, itemData);
      } else {
        await addInventoryItem(user.id, itemData);
      }
      
      // Refresh data
      loadInventory(user.id);
      loadDashboardData(user.id);
      
      navigation.goBack();
    } catch (error) {
      console.error('Error saving item:', error);
      Alert.alert('Error', 'Failed to save item');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Image Section */}
      <View style={styles.imageSection}>
        {imagePath ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: imagePath }} style={styles.image} />
            <TouchableOpacity style={styles.removeImageButton} onPress={handleRemoveImage}>
              <Ionicons name="close-circle" size={28} color={colors.error} />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.imagePlaceholder} onPress={handlePickImage}>
            <Ionicons name="camera-outline" size={40} color={colors.textMuted} />
            <Text style={styles.imagePlaceholderText}>Add Photo</Text>
          </TouchableOpacity>
        )}
        {imagePath && (
          <GlowButton
            title="Change Photo"
            onPress={handlePickImage}
            variant="ghost"
            size="small"
            icon="camera-outline"
            style={styles.changePhotoButton}
          />
        )}
      </View>

      {/* Form Fields */}
      <GlowCard style={styles.formCard}>
        {/* Name */}
        <View style={styles.field}>
          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter item name"
            placeholderTextColor={colors.textMuted}
          />
        </View>

        {/* Quantity and Unit */}
        <View style={styles.row}>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={styles.label}>Quantity *</Text>
            <TextInput
              style={styles.input}
              value={qty}
              onChangeText={setQty}
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={[styles.field, { flex: 1, marginLeft: spacing.md }]}>
            <Text style={styles.label}>Unit</Text>
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => setShowUnitPicker(!showUnitPicker)}
            >
              <Text style={styles.pickerButtonText}>{unit}</Text>
              <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Unit Picker */}
        {showUnitPicker && (
          <ScrollView style={styles.pickerList} nestedScrollEnabled>
            {UNIT_OPTIONS.map((u) => (
              <TouchableOpacity
                key={u}
                style={[styles.pickerItem, unit === u && styles.pickerItemSelected]}
                onPress={() => {
                  setUnit(u);
                  setShowUnitPicker(false);
                }}
              >
                <Text style={[styles.pickerItemText, unit === u && styles.pickerItemTextSelected]}>
                  {u}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Low Stock Threshold */}
        <View style={styles.field}>
          <Text style={styles.label}>Low Stock Alert (optional)</Text>
          <TextInput
            style={styles.input}
            value={lowStockThreshold}
            onChangeText={setLowStockThreshold}
            placeholder="Alert when below this quantity"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
          />
        </View>

        {/* Expiry Date */}
        <View style={styles.field}>
          <Text style={styles.label}>Expiry Date (optional)</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={[styles.pickerButtonText, !expiry && styles.placeholderText]}>
              {expiry ? formatDateForInput(expiry.toISOString()) : 'Select date'}
            </Text>
            <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          {expiry && (
            <TouchableOpacity
              style={styles.clearDateButton}
              onPress={() => setExpiry(null)}
            >
              <Text style={styles.clearDateText}>Clear date</Text>
            </TouchableOpacity>
          )}
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={expiry || new Date()}
            mode="date"
            display="default"
            onChange={handleDateChange}
            minimumDate={new Date()}
          />
        )}

        {/* Cost */}
        <View style={styles.field}>
          <Text style={styles.label}>Cost per Unit (optional)</Text>
          <View style={styles.costInput}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              value={cost}
              onChangeText={setCost}
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Supplier */}
        <View style={styles.field}>
          <Text style={styles.label}>Supplier (optional)</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowSupplierPicker(!showSupplierPicker)}
          >
            <Text style={[styles.pickerButtonText, !supplierId && styles.placeholderText]}>
              {supplierId
                ? suppliers.find((s) => s.id === supplierId)?.name || 'Select supplier'
                : 'Select supplier'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Supplier Picker */}
        {showSupplierPicker && (
          <ScrollView style={styles.pickerList} nestedScrollEnabled>
            <TouchableOpacity
              style={[styles.pickerItem, !supplierId && styles.pickerItemSelected]}
              onPress={() => {
                setSupplierId(null);
                setShowSupplierPicker(false);
              }}
            >
              <Text style={[styles.pickerItemText, !supplierId && styles.pickerItemTextSelected]}>
                None
              </Text>
            </TouchableOpacity>
            {suppliers.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={[styles.pickerItem, supplierId === s.id && styles.pickerItemSelected]}
                onPress={() => {
                  setSupplierId(s.id!);
                  setShowSupplierPicker(false);
                }}
              >
                <Text
                  style={[styles.pickerItemText, supplierId === s.id && styles.pickerItemTextSelected]}
                >
                  {s.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </GlowCard>

      {/* Save Button */}
      <View style={styles.buttonContainer}>
        <GlowButton
          title={isEditing ? 'Save Changes' : 'Add Item'}
          onPress={handleSave}
          variant="primary"
          size="large"
          loading={saving}
          icon={isEditing ? 'checkmark' : 'add'}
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
    paddingBottom: spacing.xxl,
  },
  imageSection: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: 150,
    height: 150,
    borderRadius: borderRadius.lg,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: colors.background,
    borderRadius: 14,
  },
  imagePlaceholder: {
    width: 150,
    height: 150,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  imagePlaceholderText: {
    color: colors.textMuted,
    marginTop: spacing.sm,
    fontSize: 14,
  },
  changePhotoButton: {
    marginTop: spacing.sm,
  },
  formCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  field: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  input: {
    ...commonStyles.input,
  },
  row: {
    flexDirection: 'row',
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...commonStyles.input,
  },
  pickerButtonText: {
    color: colors.textPrimary,
    fontSize: 16,
  },
  placeholderText: {
    color: colors.textMuted,
  },
  pickerList: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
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
  clearDateButton: {
    marginTop: spacing.xs,
  },
  clearDateText: {
    color: colors.purple,
    fontSize: 12,
  },
  costInput: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    color: colors.textSecondary,
    fontSize: 16,
    marginRight: spacing.sm,
  },
  buttonContainer: {
    paddingHorizontal: spacing.md,
  },
});

export default InventoryFormScreen;
