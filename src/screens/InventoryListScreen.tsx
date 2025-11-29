// InventoryListScreen - List of inventory items with search and filter

import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';
import {
  SearchBar,
  FilterChips,
  ItemCard,
  EmptyState,
  LoadingSpinner,
  GlowButton,
} from '../components';
import { useAuthStore, useAppStore } from '../store';
import { InventoryItem, InventoryFilter } from '../types';
import { searchInventoryItems } from '../database';

export const InventoryListScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const {
    inventoryItems,
    inventoryFilter,
    inventorySearchQuery,
    isLoadingInventory,
    loadInventory,
    setInventoryFilter,
    setInventorySearchQuery,
  } = useAppStore();

  const [refreshing, setRefreshing] = useState(false);
  const [filteredItems, setFilteredItems] = useState<InventoryItem[]>([]);

  // Load inventory on focus
  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        loadInventory(user.id);
      }
    }, [user?.id, inventoryFilter])
  );

  // Apply search filter
  useEffect(() => {
    const applySearch = async () => {
      if (!user?.id) return;
      
      if (inventorySearchQuery.trim()) {
        const results = await searchInventoryItems(user.id, inventorySearchQuery);
        setFilteredItems(results);
      } else {
        setFilteredItems(inventoryItems);
      }
    };
    
    applySearch();
  }, [inventorySearchQuery, inventoryItems, user?.id]);

  // Handle filter change
  const handleFilterChange = useCallback((filter: InventoryFilter) => {
    setInventoryFilter(filter);
    if (user?.id) {
      loadInventory(user.id);
    }
  }, [user?.id]);

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    if (!user?.id) return;
    setRefreshing(true);
    await loadInventory(user.id);
    setRefreshing(false);
  }, [user?.id]);

  // Navigate to item detail
  const handleItemPress = (item: InventoryItem) => {
    navigation.navigate('InventoryDetail', { itemId: item.id });
  };

  // Navigate to add item
  const handleAddItem = () => {
    navigation.navigate('InventoryForm');
  };

  if (isLoadingInventory && !refreshing && inventoryItems.length === 0) {
    return <LoadingSpinner message="Loading inventory..." />;
  }

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <SearchBar
          value={inventorySearchQuery}
          onChangeText={setInventorySearchQuery}
          placeholder="Search items..."
        />
      </View>

      {/* Filter Chips */}
      <FilterChips
        selected={inventoryFilter}
        onSelect={handleFilterChange}
      />

      {/* Item List */}
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id?.toString() || ''}
        renderItem={({ item }) => (
          <ItemCard item={item} onPress={() => handleItemPress(item)} />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.purple}
            colors={[colors.purple]}
          />
        }
        contentContainerStyle={[
          styles.listContent,
          filteredItems.length === 0 && styles.emptyListContent,
        ]}
        ListEmptyComponent={
          <EmptyState
            icon="cube-outline"
            title={inventorySearchQuery ? "No Results" : "No Items Yet"}
            message={
              inventorySearchQuery
                ? "Try a different search term"
                : "Add your first inventory item to get started"
            }
            actionLabel={inventorySearchQuery ? undefined : "Add Item"}
            onAction={inventorySearchQuery ? undefined : handleAddItem}
          />
        }
      />

      {/* Floating Add Button */}
      <View style={styles.fabContainer}>
        <GlowButton
          title=""
          onPress={handleAddItem}
          variant="primary"
          icon="add"
          style={styles.fab}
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  listContent: {
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },
  emptyListContent: {
    flex: 1,
  },
  fabContainer: {
    position: 'absolute',
    bottom: spacing.xl,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
});

export default InventoryListScreen;
