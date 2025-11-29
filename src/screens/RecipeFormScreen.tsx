// RecipeFormScreen - Add/Edit recipe with ingredients

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  FlatList,
  Modal,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, commonStyles, shadows } from '../theme';
import { GlowCard, GlowButton, LoadingSpinner } from '../components';
import { useAuthStore, useAppStore } from '../store';
import {
  getRecipeWithIngredients,
  addRecipe,
  updateRecipe,
  setRecipeIngredients,
  deleteRecipe,
  getInventoryItems,
} from '../database';
import { InventoryItem, RecipeIngredient } from '../types';
import { formatNumber, roundToTwo } from '../utils/helpers';
import { pickImage, deleteLocalImage } from '../utils/imageManager';

interface IngredientInput {
  inventoryId: number;
  name: string;
  unit: string;
  amountNeeded: string;
  cost: number | null;
}

export const RecipeFormScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuthStore();
  const { loadRecipes, loadDashboardData } = useAppStore();

  const recipeId = route.params?.recipeId;
  const isEditing = !!recipeId;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  
  // Form state
  const [name, setName] = useState('');
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [ingredients, setIngredients] = useState<IngredientInput[]>([]);
  const [originalImagePath, setOriginalImagePath] = useState<string | null>(null);
  
  // Picker state
  const [showIngredientPicker, setShowIngredientPicker] = useState(false);

  // Calculate total cost
  const totalCost = ingredients.reduce((sum, ing) => {
    const amount = parseFloat(ing.amountNeeded) || 0;
    const cost = ing.cost || 0;
    return sum + roundToTwo(amount * cost);
  }, 0);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      if (!user?.id) return;
      
      try {
        // Load inventory items
        const items = await getInventoryItems(user.id);
        setInventoryItems(items);
        
        // Load recipe if editing
        if (recipeId) {
          const recipe = await getRecipeWithIngredients(recipeId);
          if (recipe) {
            setName(recipe.name);
            setImagePath(recipe.imagePath);
            setOriginalImagePath(recipe.imagePath);
            setIngredients(
              recipe.ingredients.map((ing) => ({
                inventoryId: ing.inventoryId,
                name: ing.ingredientName || '',
                unit: ing.ingredientUnit || '',
                amountNeeded: ing.amountNeeded.toString(),
                cost: items.find((i) => i.id === ing.inventoryId)?.cost || null,
              }))
            );
          }
        }
      } catch (error) {
        console.error('Error loading data:', error);
        Alert.alert('Error', 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [recipeId, user?.id]);

  // Update navigation title
  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Recipe' : 'Create Recipe',
    });
  }, [isEditing, navigation]);

  // Handle image pick
  const handlePickImage = async () => {
    const uri = await pickImage();
    if (uri) {
      if (imagePath && imagePath !== originalImagePath) {
        await deleteLocalImage(imagePath);
      }
      setImagePath(uri);
    }
  };

  // Handle remove image
  const handleRemoveImage = () => {
    Alert.alert('Remove Image', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => setImagePath(null) },
    ]);
  };

  // Add ingredient
  const handleAddIngredient = (item: InventoryItem) => {
    if (ingredients.some((ing) => ing.inventoryId === item.id)) {
      Alert.alert('Already Added', 'This ingredient is already in the recipe');
      return;
    }
    
    setIngredients([
      ...ingredients,
      {
        inventoryId: item.id!,
        name: item.name,
        unit: item.unit,
        amountNeeded: '',
        cost: item.cost,
      },
    ]);
    setShowIngredientPicker(false);
  };

  // Update ingredient amount
  const handleUpdateAmount = (index: number, amount: string) => {
    const updated = [...ingredients];
    updated[index].amountNeeded = amount;
    setIngredients(updated);
  };

  // Remove ingredient
  const handleRemoveIngredient = (index: number) => {
    const updated = ingredients.filter((_, i) => i !== index);
    setIngredients(updated);
  };

  // Validate form
  const validateForm = (): boolean => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter a recipe name');
      return false;
    }
    if (ingredients.length === 0) {
      Alert.alert('Validation Error', 'Please add at least one ingredient');
      return false;
    }
    for (const ing of ingredients) {
      if (!ing.amountNeeded || parseFloat(ing.amountNeeded) <= 0) {
        Alert.alert('Validation Error', `Please enter a valid amount for ${ing.name}`);
        return false;
      }
    }
    return true;
  };

  // Handle save
  const handleSave = async () => {
    if (!validateForm() || !user?.id) return;
    
    setSaving(true);
    try {
      let id = recipeId;
      
      if (isEditing) {
        if (originalImagePath && originalImagePath !== imagePath) {
          await deleteLocalImage(originalImagePath);
        }
        await updateRecipe(recipeId, { name: name.trim(), imagePath });
      } else {
        id = await addRecipe(user.id, { name: name.trim(), imagePath });
      }
      
      // Save ingredients
      await setRecipeIngredients(
        id,
        ingredients.map((ing) => ({
          inventoryId: ing.inventoryId,
          amountNeeded: parseFloat(ing.amountNeeded),
        }))
      );
      
      loadRecipes(user.id);
      loadDashboardData(user.id);
      
      navigation.goBack();
    } catch (error) {
      console.error('Error saving recipe:', error);
      Alert.alert('Error', 'Failed to save recipe');
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = () => {
    Alert.alert(
      'Delete Recipe',
      `Are you sure you want to delete "${name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (imagePath) {
                await deleteLocalImage(imagePath);
              }
              await deleteRecipe(recipeId);
              if (user?.id) {
                loadRecipes(user.id);
                loadDashboardData(user.id);
              }
              navigation.goBack();
            } catch (error) {
              console.error('Error deleting recipe:', error);
              Alert.alert('Error', 'Failed to delete recipe');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  // Available items (not yet added)
  const availableItems = inventoryItems.filter(
    (item) => !ingredients.some((ing) => ing.inventoryId === item.id)
  );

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

      {/* Recipe Name */}
      <GlowCard style={styles.formCard}>
        <View style={styles.field}>
          <Text style={styles.label}>Recipe Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter recipe name"
            placeholderTextColor={colors.textMuted}
          />
        </View>
      </GlowCard>

      {/* Ingredients Section */}
      <GlowCard style={styles.formCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Ingredients</Text>
          <GlowButton
            title="Add"
            onPress={() => setShowIngredientPicker(true)}
            variant="ghost"
            size="small"
            icon="add"
          />
        </View>

        {ingredients.length === 0 ? (
          <Text style={styles.emptyText}>No ingredients added yet</Text>
        ) : (
          ingredients.map((ing, index) => (
            <View key={ing.inventoryId} style={styles.ingredientRow}>
              <View style={styles.ingredientInfo}>
                <Text style={styles.ingredientName}>{ing.name}</Text>
                {ing.cost && (
                  <Text style={styles.ingredientCost}>
                    ₹{formatNumber(roundToTwo((parseFloat(ing.amountNeeded) || 0) * ing.cost))}
                  </Text>
                )}
              </View>
              <View style={styles.ingredientAmount}>
                <TextInput
                  style={styles.amountInput}
                  value={ing.amountNeeded}
                  onChangeText={(text) => handleUpdateAmount(index, text)}
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                />
                <Text style={styles.unitText}>{ing.unit}</Text>
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => handleRemoveIngredient(index)}
              >
                <Ionicons name="close" size={20} color={colors.error} />
              </TouchableOpacity>
            </View>
          ))
        )}

        {/* Total Cost */}
        {ingredients.length > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Cost</Text>
            <Text style={styles.totalValue}>₹{formatNumber(roundToTwo(totalCost))}</Text>
          </View>
        )}
      </GlowCard>

      {/* Ingredient Picker Modal */}
      <Modal
        visible={showIngredientPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowIngredientPicker(false)}
      >
        <View style={styles.pickerOverlay}>
          <View style={styles.pickerContainer}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Ingredient</Text>
              <TouchableOpacity onPress={() => setShowIngredientPicker(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            
            {availableItems.length === 0 ? (
              <Text style={styles.emptyText}>
                No items available. Add inventory items first.
              </Text>
            ) : (
              <FlatList
                data={availableItems}
                keyExtractor={(item) => item.id?.toString() || ''}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.pickerItem}
                    onPress={() => handleAddIngredient(item)}
                  >
                    <Text style={styles.pickerItemName}>{item.name}</Text>
                    <Text style={styles.pickerItemUnit}>
                      {formatNumber(item.qty)} {item.unit}
                    </Text>
                  </TouchableOpacity>
                )}
                style={styles.pickerList}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <GlowButton
          title={isEditing ? 'Save Changes' : 'Create Recipe'}
          onPress={handleSave}
          variant="primary"
          size="large"
          loading={saving}
          icon={isEditing ? 'checkmark' : 'add'}
        />
        
        {isEditing && (
          <GlowButton
            title="Delete Recipe"
            onPress={handleDelete}
            variant="danger"
            style={styles.deleteButton}
            icon="trash-outline"
          />
        )}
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
    marginBottom: spacing.md,
  },
  field: {
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  input: {
    ...commonStyles.input,
    marginBottom: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    fontSize: 18,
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
  },
  ingredientCost: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  ingredientAmount: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  amountInput: {
    backgroundColor: colors.cardLight,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    color: colors.textPrimary,
    width: 60,
    textAlign: 'center',
    fontSize: 14,
  },
  unitText: {
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    fontSize: 14,
    width: 40,
  },
  removeButton: {
    padding: spacing.xs,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.purple + '40',
  },
  totalLabel: {
    ...typography.h3,
    fontSize: 16,
  },
  totalValue: {
    ...typography.h3,
    fontSize: 18,
    color: colors.purple,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  pickerContainer: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    maxHeight: '70%',
    ...shadows.purple,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerTitle: {
    ...typography.h3,
  },
  pickerList: {
    maxHeight: 400,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerItemName: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  pickerItemUnit: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  buttonContainer: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  deleteButton: {
    marginTop: spacing.sm,
  },
});

export default RecipeFormScreen;
