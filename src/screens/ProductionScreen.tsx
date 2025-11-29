// ProductionScreen - Produce recipes and deduct ingredients

import React, { useEffect, useState, useCallback } from 'react';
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
import { colors, spacing, typography, borderRadius, commonStyles, shadows } from '../theme';
import { GlowCard, GlowButton, LoadingSpinner, EmptyState } from '../components';
import { useAuthStore, useAppStore } from '../store';
import {
  getRecipes,
  checkRecipeAvailability,
  calculateRecipeCost,
  executeProduction,
} from '../database';
import { Recipe } from '../types';
import { formatNumber, roundToTwo } from '../utils/helpers';

interface IngredientAvailability {
  inventoryId: number;
  name: string;
  unit: string;
  required: number;
  available: number;
  sufficient: boolean;
}

export const ProductionScreen: React.FC = () => {
  const { user } = useAuthStore();
  const { loadInventory, loadDashboardData } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [showRecipePicker, setShowRecipePicker] = useState(false);
  const [checking, setChecking] = useState(false);
  const [producing, setProducing] = useState(false);
  
  // Availability check results
  const [canProduce, setCanProduce] = useState(false);
  const [ingredients, setIngredients] = useState<IngredientAvailability[]>([]);
  const [totalCost, setTotalCost] = useState(0);

  // Load recipes
  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
          const data = await getRecipes(user.id);
          setRecipes(data);
        } catch (error) {
          console.error('Error loading recipes:', error);
        } finally {
          setLoading(false);
        }
      };
      load();
    }, [user?.id])
  );

  // Check availability when recipe or quantity changes
  useEffect(() => {
    const check = async () => {
      if (!selectedRecipeId) {
        setIngredients([]);
        setCanProduce(false);
        setTotalCost(0);
        return;
      }
      
      const qty = parseFloat(quantity) || 0;
      if (qty <= 0) {
        setIngredients([]);
        setCanProduce(false);
        setTotalCost(0);
        return;
      }
      
      setChecking(true);
      try {
        const result = await checkRecipeAvailability(selectedRecipeId, qty);
        setCanProduce(result.canProduce);
        setIngredients(result.ingredients);
        
        const cost = await calculateRecipeCost(selectedRecipeId, qty);
        setTotalCost(cost);
      } catch (error) {
        console.error('Error checking availability:', error);
      } finally {
        setChecking(false);
      }
    };
    
    check();
  }, [selectedRecipeId, quantity]);

  // Handle produce
  const handleProduce = async () => {
    if (!selectedRecipeId || !user?.id) return;
    
    const qty = parseFloat(quantity) || 0;
    if (qty <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a valid quantity');
      return;
    }
    
    if (!canProduce) {
      Alert.alert('Insufficient Stock', 'You don\'t have enough ingredients to produce this recipe');
      return;
    }
    
    const recipeName = recipes.find((r) => r.id === selectedRecipeId)?.name || 'Recipe';
    
    Alert.alert(
      'Confirm Production',
      `Produce ${formatNumber(qty)} ${recipeName}?\n\nThis will deduct ingredients from your inventory.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Produce',
          onPress: async () => {
            setProducing(true);
            try {
              await executeProduction(user.id, selectedRecipeId, qty);
              
              // Refresh data
              loadInventory(user.id);
              loadDashboardData(user.id);
              
              // Reset form
              setQuantity('1');
              setSelectedRecipeId(null);
              
              Alert.alert(
                'Production Complete',
                `Successfully produced ${formatNumber(qty)} ${recipeName}`,
                [{ text: 'OK' }]
              );
            } catch (error: any) {
              console.error('Error producing:', error);
              Alert.alert('Production Failed', error.message || 'Failed to produce recipe');
            } finally {
              setProducing(false);
            }
          },
        },
      ]
    );
  };

  const selectedRecipe = recipes.find((r) => r.id === selectedRecipeId);

  if (loading) {
    return <LoadingSpinner message="Loading recipes..." />;
  }

  if (recipes.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="restaurant-outline"
          title="No Recipes"
          message="Create recipes first to start production"
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Recipe Selector */}
      <GlowCard style={styles.card}>
        <Text style={styles.label}>Select Recipe</Text>
        <TouchableOpacity
          style={styles.pickerButton}
          onPress={() => setShowRecipePicker(!showRecipePicker)}
        >
          <Text style={[styles.pickerButtonText, !selectedRecipe && styles.placeholderText]}>
            {selectedRecipe?.name || 'Choose a recipe'}
          </Text>
          <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
        
        {showRecipePicker && (
          <View style={styles.pickerList}>
            {recipes.map((recipe) => (
              <TouchableOpacity
                key={recipe.id}
                style={[
                  styles.pickerItem,
                  selectedRecipeId === recipe.id && styles.pickerItemSelected,
                ]}
                onPress={() => {
                  setSelectedRecipeId(recipe.id!);
                  setShowRecipePicker(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    selectedRecipeId === recipe.id && styles.pickerItemTextSelected,
                  ]}
                >
                  {recipe.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </GlowCard>

      {/* Quantity Input */}
      <GlowCard style={styles.card}>
        <Text style={styles.label}>Quantity to Produce</Text>
        <TextInput
          style={styles.input}
          value={quantity}
          onChangeText={setQuantity}
          placeholder="1"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />
      </GlowCard>

      {/* Ingredients Check */}
      {selectedRecipeId && (
        <GlowCard style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Ingredient Check</Text>
            {checking && (
              <Text style={styles.checkingText}>Checking...</Text>
            )}
          </View>
          
          {ingredients.length === 0 && !checking ? (
            <Text style={styles.emptyText}>No ingredients in this recipe</Text>
          ) : (
            <>
              {ingredients.map((ing) => (
                <View key={ing.inventoryId} style={styles.ingredientRow}>
                  <View style={styles.ingredientInfo}>
                    <Text style={styles.ingredientName}>{ing.name}</Text>
                    <Text style={styles.ingredientDetail}>
                      Need: {formatNumber(ing.required)} {ing.unit} | Have: {formatNumber(ing.available)} {ing.unit}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: ing.sufficient ? colors.success + '20' : colors.error + '20' }
                  ]}>
                    <Ionicons
                      name={ing.sufficient ? 'checkmark' : 'close'}
                      size={16}
                      color={ing.sufficient ? colors.success : colors.error}
                    />
                  </View>
                </View>
              ))}
              
              {/* Total Cost */}
              {totalCost > 0 && (
                <View style={styles.costRow}>
                  <Text style={styles.costLabel}>Production Cost</Text>
                  <Text style={styles.costValue}>₹{formatNumber(roundToTwo(totalCost))}</Text>
                </View>
              )}
            </>
          )}
        </GlowCard>
      )}

      {/* Production Status */}
      {selectedRecipeId && ingredients.length > 0 && (
        <GlowCard
          style={[
            styles.statusCard,
            { borderColor: canProduce ? colors.success : colors.error },
          ]}
        >
          <Ionicons
            name={canProduce ? 'checkmark-circle' : 'alert-circle'}
            size={24}
            color={canProduce ? colors.success : colors.error}
          />
          <Text style={[styles.statusText, { color: canProduce ? colors.success : colors.error }]}>
            {canProduce
              ? 'All ingredients available!'
              : 'Insufficient ingredients'}
          </Text>
        </GlowCard>
      )}

      {/* Produce Button */}
      <View style={styles.buttonContainer}>
        <GlowButton
          title={producing ? 'Producing...' : 'Produce'}
          onPress={handleProduce}
          variant="secondary"
          size="large"
          icon="construct"
          disabled={!selectedRecipeId || !canProduce || producing}
          loading={producing}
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    fontSize: 16,
  },
  checkingText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  emptyText: {
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  ingredientInfo: {
    flex: 1,
  },
  ingredientName: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  ingredientDetail: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.purple + '40',
  },
  costLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  costValue: {
    fontSize: 16,
    color: colors.purple,
    fontWeight: '600',
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  buttonContainer: {
    marginTop: spacing.md,
  },
});

export default ProductionScreen;
