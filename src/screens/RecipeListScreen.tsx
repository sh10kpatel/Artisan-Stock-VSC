// RecipeListScreen - List of recipes

import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { colors, spacing } from '../theme';
import {
  SearchBar,
  RecipeCard,
  EmptyState,
  LoadingSpinner,
  GlowButton,
} from '../components';
import { useAuthStore, useAppStore } from '../store';
import { RecipeWithIngredients } from '../types';
import { getRecipesWithIngredients } from '../database';

export const RecipeListScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const { recipes, isLoadingRecipes, loadRecipes } = useAppStore();

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recipesWithIngredients, setRecipesWithIngredients] = useState<RecipeWithIngredients[]>([]);
  const [loading, setLoading] = useState(true);

  // Load recipes on focus
  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
          const data = await getRecipesWithIngredients(user.id);
          setRecipesWithIngredients(data);
        } catch (error) {
          console.error('Error loading recipes:', error);
        } finally {
          setLoading(false);
        }
      };
      load();
    }, [user?.id])
  );

  // Filter by search
  const filteredRecipes = recipesWithIngredients.filter((recipe) =>
    recipe.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    if (!user?.id) return;
    setRefreshing(true);
    try {
      const data = await getRecipesWithIngredients(user.id);
      setRecipesWithIngredients(data);
    } catch (error) {
      console.error('Error refreshing recipes:', error);
    } finally {
      setRefreshing(false);
    }
  }, [user?.id]);

  // Navigate to recipe detail
  const handleRecipePress = (recipe: RecipeWithIngredients) => {
    navigation.navigate('RecipeForm', { recipeId: recipe.id });
  };

  // Navigate to add recipe
  const handleAddRecipe = () => {
    navigation.navigate('RecipeForm');
  };

  if (loading && recipesWithIngredients.length === 0) {
    return <LoadingSpinner message="Loading recipes..." />;
  }

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search recipes..."
        />
      </View>

      {/* Recipe List */}
      <FlatList
        data={filteredRecipes}
        keyExtractor={(item) => item.id?.toString() || ''}
        renderItem={({ item }) => (
          <RecipeCard recipe={item} onPress={() => handleRecipePress(item)} />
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
          filteredRecipes.length === 0 && styles.emptyListContent,
        ]}
        ListEmptyComponent={
          <EmptyState
            icon="restaurant-outline"
            title={searchQuery ? "No Results" : "No Recipes Yet"}
            message={
              searchQuery
                ? "Try a different search term"
                : "Create your first recipe to track production costs"
            }
            actionLabel={searchQuery ? undefined : "Create Recipe"}
            onAction={searchQuery ? undefined : handleAddRecipe}
          />
        }
      />

      {/* Floating Add Button */}
      <View style={styles.fabContainer}>
        <GlowButton
          title=""
          onPress={handleAddRecipe}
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
    paddingBottom: spacing.sm,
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
    bottom: spacing.lg,
    right: spacing.lg,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    paddingHorizontal: 0,
  },
});

export default RecipeListScreen;
