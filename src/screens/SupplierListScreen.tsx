// SupplierListScreen - List and search suppliers

import React, { useState, useCallback } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';
import {
  SearchBar,
  EmptyState,
  LoadingSpinner,
  SupplierCard,
  GlowButton,
} from '../components';
import { useAuthStore, useAppStore } from '../store';
import { getSuppliers } from '../database';
import { Supplier, RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const SupplierListScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuthStore();
  const { suppliers, loadSuppliers } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Load suppliers
  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
          await loadSuppliers(user.id);
        } catch (error) {
          console.error('Error loading suppliers:', error);
        } finally {
          setLoading(false);
        }
      };
      load();
    }, [user?.id, loadSuppliers])
  );

  // Refresh handler
  const handleRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    try {
      await loadSuppliers(user.id);
    } catch (error) {
      console.error('Error refreshing suppliers:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Filter suppliers by search query
  const filteredSuppliers = suppliers.filter((supplier) =>
    supplier.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    supplier.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    supplier.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Navigate to detail/form
  const handleSupplierPress = (supplier: Supplier) => {
    navigation.navigate('SupplierForm', { supplierId: supplier.id });
  };

  const handleAddPress = () => {
    navigation.navigate('SupplierForm', {});
  };

  if (loading) {
    return <LoadingSpinner message="Loading suppliers..." />;
  }

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search suppliers..."
        />
      </View>

      {/* Suppliers List */}
      <FlatList
        data={filteredSuppliers}
        keyExtractor={(item) => item.id!.toString()}
        renderItem={({ item }) => (
          <SupplierCard
            supplier={item}
            onPress={() => handleSupplierPress(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.purple}
            colors={[colors.purple]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title={searchQuery ? 'No Results' : 'No Suppliers'}
            message={
              searchQuery
                ? 'Try a different search term'
                : 'Add your first supplier'
            }
          />
        }
      />

      {/* FAB */}
      <View style={styles.fabContainer}>
        <GlowButton
          title="Add Supplier"
          onPress={handleAddPress}
          variant="secondary"
          icon="add"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    padding: spacing.md,
    paddingBottom: 0,
  },
  listContent: {
    padding: spacing.md,
    paddingTop: spacing.sm,
    flexGrow: 1,
  },
  fabContainer: {
    position: 'absolute',
    bottom: spacing.lg,
    right: spacing.lg,
    left: spacing.lg,
  },
});

export default SupplierListScreen;
