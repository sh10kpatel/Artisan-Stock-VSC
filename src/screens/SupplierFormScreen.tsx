// SupplierFormScreen - Add/Edit supplier

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, spacing, typography, commonStyles } from '../theme';
import { GlowCard, GlowButton, LoadingSpinner } from '../components';
import { useAuthStore, useAppStore } from '../store';
import {
  getSuppliers,
  addSupplier,
  updateSupplier,
  deleteSupplier,
} from '../database';
import { Supplier, RootStackParamList } from '../types';

type RoutePropType = RouteProp<RootStackParamList, 'SupplierForm'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const SupplierFormScreen: React.FC = () => {
  const route = useRoute<RoutePropType>();
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuthStore();
  const { loadSuppliers } = useAppStore();

  const supplierId = route.params?.supplierId;
  const isEditing = !!supplierId;

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  // Load existing supplier data
  useEffect(() => {
    const load = async () => {
      if (!supplierId || !user?.id) return;
      
      setLoading(true);
      try {
        const suppliers = await getSuppliers(user.id);
        const supplier = suppliers.find((s) => s.id === supplierId);
        
        if (supplier) {
          setName(supplier.name);
          setPhone(supplier.phone || '');
          setEmail(supplier.email || '');
          setNotes(supplier.notes || '');
        }
      } catch (error) {
        console.error('Error loading supplier:', error);
        Alert.alert('Error', 'Failed to load supplier details');
      } finally {
        setLoading(false);
      }
    };
    
    load();
  }, [supplierId, user?.id]);

  // Update navigation title
  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Supplier' : 'Add Supplier',
    });
  }, [navigation, isEditing]);

  // Validate and save
  const handleSave = async () => {
    if (!user?.id) return;
    
    // Validation
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Supplier name is required');
      return;
    }
    
    // Email validation (if provided)
    if (email.trim() && !email.includes('@')) {
      Alert.alert('Validation Error', 'Please enter a valid email address');
      return;
    }
    
    setSaving(true);
    try {
      const supplierData: Supplier = {
        userId: user.id,
        name: name.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
        notes: notes.trim() || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      if (isEditing && supplierId) {
        await updateSupplier(supplierId, supplierData);
      } else {
        await addSupplier(user.id, supplierData);
      }
      
      // Refresh supplier list
      loadSuppliers(user.id);
      
      navigation.goBack();
    } catch (error: any) {
      console.error('Error saving supplier:', error);
      Alert.alert('Error', error.message || 'Failed to save supplier');
    } finally {
      setSaving(false);
    }
  };

  // Delete supplier
  const handleDelete = () => {
    if (!supplierId || !user?.id) return;
    
    Alert.alert(
      'Delete Supplier',
      'Are you sure you want to delete this supplier? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await deleteSupplier(supplierId);
              loadSuppliers(user.id);
              navigation.goBack();
            } catch (error: any) {
              console.error('Error deleting supplier:', error);
              Alert.alert('Error', error.message || 'Failed to delete supplier');
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return <LoadingSpinner message="Loading supplier..." />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Name */}
        <GlowCard style={styles.card}>
          <Text style={styles.label}>Supplier Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter supplier name"
            placeholderTextColor={colors.textMuted}
          />
        </GlowCard>

        {/* Phone */}
        <GlowCard style={styles.card}>
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="Enter phone number"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
          />
        </GlowCard>

        {/* Email */}
        <GlowCard style={styles.card}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Enter email address"
            placeholderTextColor={colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </GlowCard>

        {/* Notes */}
        <GlowCard style={styles.card}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Additional notes about this supplier..."
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </GlowCard>

        {/* Actions */}
        <View style={styles.actions}>
          <GlowButton
            title={saving ? 'Saving...' : 'Save Supplier'}
            onPress={handleSave}
            variant="primary"
            size="large"
            disabled={saving}
            loading={saving}
          />
          
          {isEditing && (
            <GlowButton
              title="Delete Supplier"
              onPress={handleDelete}
              variant="secondary"
              size="large"
              style={styles.deleteButton}
              disabled={saving}
            />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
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
    minHeight: 100,
    paddingTop: spacing.md,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  deleteButton: {
    backgroundColor: colors.error + '20',
  },
});

export default SupplierFormScreen;
