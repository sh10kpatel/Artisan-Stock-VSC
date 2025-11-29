// PrepPlannerScreen - Plan production and generate shopping list

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, commonStyles } from '../theme';
import { GlowCard, GlowButton, LoadingSpinner, EmptyState } from '../components';
import { useAuthStore } from '../store';
import {
  getRecipes,
  getRecipeWithIngredients,
  getInventoryItems,
  calculateRecipeCost,
} from '../database';
import { Recipe, RecipeIngredient, InventoryItem } from '../types';
import { formatNumber, roundToTwo } from '../utils/helpers';

interface PlanItem {
  recipeId: number;
  recipeName: string;
  quantity: number;
}

interface ShoppingItem {
  inventoryId: number;
  name: string;
  unit: string;
  needed: number;
  available: number;
  toBuy: number;
}

export const PrepPlannerScreen: React.FC = () => {
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  
  // Data
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  
  // Planning state
  const [planItems, setPlanItems] = useState<PlanItem[]>([]);
  const [showRecipePicker, setShowRecipePicker] = useState(false);
  
  // Results
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([]);
  const [totalCost, setTotalCost] = useState(0);
  const [showResults, setShowResults] = useState(false);

  // Load data
  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
          const [recipesData, inventoryData] = await Promise.all([
            getRecipes(user.id),
            getInventoryItems(user.id),
          ]);
          setRecipes(recipesData);
          setInventory(inventoryData);
        } catch (error) {
          console.error('Error loading data:', error);
        } finally {
          setLoading(false);
        }
      };
      load();
    }, [user?.id])
  );

  // Add recipe to plan
  const handleAddRecipe = (recipe: Recipe) => {
    const existing = planItems.find((p) => p.recipeId === recipe.id);
    if (existing) {
      setPlanItems(
        planItems.map((p) =>
          p.recipeId === recipe.id ? { ...p, quantity: p.quantity + 1 } : p
        )
      );
    } else {
      setPlanItems([
        ...planItems,
        { recipeId: recipe.id!, recipeName: recipe.name, quantity: 1 },
      ]);
    }
    setShowRecipePicker(false);
    setShowResults(false);
  };

  // Update plan quantity
  const updatePlanQuantity = (recipeId: number, quantity: string) => {
    const qty = parseFloat(quantity) || 0;
    if (qty <= 0) {
      setPlanItems(planItems.filter((p) => p.recipeId !== recipeId));
    } else {
      setPlanItems(
        planItems.map((p) =>
          p.recipeId === recipeId ? { ...p, quantity: qty } : p
        )
      );
    }
    setShowResults(false);
  };

  // Remove from plan
  const removePlanItem = (recipeId: number) => {
    setPlanItems(planItems.filter((p) => p.recipeId !== recipeId));
    setShowResults(false);
  };

  // Calculate shopping list
  const calculateShoppingList = async () => {
    if (planItems.length === 0) return;
    
    setCalculating(true);
    try {
      // Aggregate all ingredients needed
      const ingredientTotals: { [key: number]: { name: string; unit: string; needed: number } } = {};
      
      let cost = 0;
      
      for (const plan of planItems) {
        const recipe = await getRecipeWithIngredients(plan.recipeId);
        if (!recipe?.ingredients) continue;
        
        // Calculate cost for this recipe
        const recipeCost = await calculateRecipeCost(plan.recipeId, plan.quantity);
        cost += recipeCost;
        
        // Aggregate ingredients
        for (const ing of recipe.ingredients) {
          if (ingredientTotals[ing.inventoryId]) {
            ingredientTotals[ing.inventoryId].needed += ing.amountNeeded * plan.quantity;
          } else {
            ingredientTotals[ing.inventoryId] = {
              name: ing.ingredientName || 'Unknown',
              unit: ing.ingredientUnit || 'units',
              needed: ing.amountNeeded * plan.quantity,
            };
          }
        }
      }
      
      // Compare with inventory
      const shopping: ShoppingItem[] = [];
      
      for (const [invId, info] of Object.entries(ingredientTotals)) {
        const inventoryId = parseInt(invId);
        const invItem = inventory.find((i) => i.id === inventoryId);
        const available = invItem?.qty || 0;
        const needed = roundToTwo(info.needed);
        const toBuy = roundToTwo(Math.max(0, needed - available));
        
        shopping.push({
          inventoryId,
          name: info.name,
          unit: info.unit,
          needed,
          available: roundToTwo(available),
          toBuy,
        });
      }
      
      // Sort by toBuy descending (items to buy first)
      shopping.sort((a, b) => b.toBuy - a.toBuy);
      
      setShoppingList(shopping);
      setTotalCost(roundToTwo(cost));
      setShowResults(true);
    } catch (error) {
      console.error('Error calculating shopping list:', error);
    } finally {
      setCalculating(false);
    }
  };

  // Clear plan
  const clearPlan = () => {
    setPlanItems([]);
    setShoppingList([]);
    setShowResults(false);
    setTotalCost(0);
  };

  // Get recipes not in plan
  const availableRecipes = recipes.filter(
    (r) => !planItems.find((p) => p.recipeId === r.id)
  );

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (recipes.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="restaurant-outline"
          title="No Recipes"
          message="Create recipes first to plan production"
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Plan Header */}
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Production Plan</Text>
        {planItems.length > 0 && (
          <TouchableOpacity onPress={clearPlan}>
            <Text style={styles.clearButton}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Add Recipe Button */}
      <GlowCard style={styles.card}>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowRecipePicker(!showRecipePicker)}
        >
          <Ionicons name="add-circle-outline" size={24} color={colors.purple} />
          <Text style={styles.addButtonText}>Add Recipe to Plan</Text>
        </TouchableOpacity>
        
        {showRecipePicker && availableRecipes.length > 0 && (
          <View style={styles.pickerList}>
            {availableRecipes.map((recipe) => (
              <TouchableOpacity
                key={recipe.id}
                style={styles.pickerItem}
                onPress={() => handleAddRecipe(recipe)}
              >
                <Text style={styles.pickerItemText}>{recipe.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        
        {showRecipePicker && availableRecipes.length === 0 && (
          <Text style={styles.emptyText}>All recipes added to plan</Text>
        )}
      </GlowCard>

      {/* Plan Items */}
      {planItems.length > 0 && (
        <GlowCard style={styles.card}>
          <Text style={styles.cardTitle}>Recipes to Produce</Text>
          {planItems.map((item) => (
            <View key={item.recipeId} style={styles.planItemRow}>
              <View style={styles.planItemInfo}>
                <Text style={styles.planItemName}>{item.recipeName}</Text>
              </View>
              <View style={styles.quantityContainer}>
                <TextInput
                  style={styles.quantityInput}
                  value={item.quantity.toString()}
                  onChangeText={(val) => updatePlanQuantity(item.recipeId, val)}
                  keyboardType="decimal-pad"
                />
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removePlanItem(item.recipeId)}
              >
                <Ionicons name="trash-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            </View>
          ))}
        </GlowCard>
      )}

      {/* Calculate Button */}
      {planItems.length > 0 && (
        <GlowButton
          title={calculating ? 'Calculating...' : 'Calculate Ingredients'}
          onPress={calculateShoppingList}
          variant="secondary"
          size="large"
          icon="calculator"
          disabled={calculating}
          loading={calculating}
        />
      )}

      {/* Results */}
      {showResults && (
        <>
          {/* Total Cost */}
          <GlowCard style={[styles.card, styles.costCard]}>
            <View style={styles.costRow}>
              <Text style={styles.costLabel}>Estimated Production Cost</Text>
              <Text style={styles.costValue}>₹{formatNumber(totalCost)}</Text>
            </View>
          </GlowCard>

          {/* Shopping List */}
          <GlowCard style={styles.card}>
            <Text style={styles.cardTitle}>Ingredient Requirements</Text>
            
            {shoppingList.length === 0 ? (
              <Text style={styles.emptyText}>No ingredients required</Text>
            ) : (
              <>
                {/* Header */}
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderText, styles.colName]}>Item</Text>
                  <Text style={[styles.tableHeaderText, styles.colNum]}>Need</Text>
                  <Text style={[styles.tableHeaderText, styles.colNum]}>Have</Text>
                  <Text style={[styles.tableHeaderText, styles.colNum]}>Buy</Text>
                </View>
                
                {/* Rows */}
                {shoppingList.map((item) => (
                  <View
                    key={item.inventoryId}
                    style={[
                      styles.tableRow,
                      item.toBuy > 0 && styles.tableRowNeedsBuy,
                    ]}
                  >
                    <View style={styles.colName}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemUnit}>{item.unit}</Text>
                    </View>
                    <Text style={[styles.tableCell, styles.colNum]}>
                      {formatNumber(item.needed)}
                    </Text>
                    <Text style={[styles.tableCell, styles.colNum]}>
                      {formatNumber(item.available)}
                    </Text>
                    <Text
                      style={[
                        styles.tableCell,
                        styles.colNum,
                        item.toBuy > 0 ? styles.toBuyText : styles.sufficientText,
                      ]}
                    >
                      {item.toBuy > 0 ? formatNumber(item.toBuy) : '✓'}
                    </Text>
                  </View>
                ))}
                
                {/* Summary */}
                <View style={styles.summaryRow}>
                  <Ionicons
                    name={shoppingList.some((s) => s.toBuy > 0) ? 'cart' : 'checkmark-circle'}
                    size={20}
                    color={shoppingList.some((s) => s.toBuy > 0) ? colors.warning : colors.success}
                  />
                  <Text style={styles.summaryText}>
                    {shoppingList.filter((s) => s.toBuy > 0).length} items need to be purchased
                  </Text>
                </View>
              </>
            )}
          </GlowCard>
        </>
      )}

      {/* Empty State */}
      {planItems.length === 0 && (
        <View style={styles.emptyContainer}>
          <Ionicons name="clipboard-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>Start Planning</Text>
          <Text style={styles.emptyMessage}>
            Add recipes to your plan to calculate ingredient requirements and generate a shopping list
          </Text>
        </View>
      )}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h2,
    fontSize: 18,
  },
  clearButton: {
    color: colors.error,
    fontSize: 14,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardTitle: {
    ...typography.h3,
    fontSize: 16,
    marginBottom: spacing.md,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  addButtonText: {
    color: colors.purple,
    fontSize: 16,
    fontWeight: '500',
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
  pickerItemText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  emptyText: {
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  planItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  planItemInfo: {
    flex: 1,
  },
  planItemName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  quantityContainer: {
    marginRight: spacing.md,
  },
  quantityInput: {
    backgroundColor: colors.cardLight,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    color: colors.textPrimary,
    fontSize: 14,
    width: 60,
    textAlign: 'center',
  },
  removeButton: {
    padding: spacing.xs,
  },
  costCard: {
    marginTop: spacing.lg,
    borderColor: colors.purple,
    borderWidth: 1,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  costLabel: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  costValue: {
    color: colors.purple,
    fontSize: 20,
    fontWeight: '700',
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.purple + '40',
  },
  tableHeaderText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableRowNeedsBuy: {
    backgroundColor: colors.warning + '10',
  },
  tableCell: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  colName: {
    flex: 2,
  },
  colNum: {
    flex: 1,
    textAlign: 'center',
  },
  itemName: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  itemUnit: {
    color: colors.textMuted,
    fontSize: 12,
  },
  toBuyText: {
    color: colors.warning,
    fontWeight: '600',
  },
  sufficientText: {
    color: colors.success,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  summaryText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyTitle: {
    ...typography.h2,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyMessage: {
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default PrepPlannerScreen;
