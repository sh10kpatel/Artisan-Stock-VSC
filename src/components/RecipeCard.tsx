// RecipeCard - Recipe card component

import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing, shadows } from '../theme';
import { RecipeWithIngredients } from '../types';
import { formatNumber } from '../utils/helpers';

interface RecipeCardProps {
  recipe: RecipeWithIngredients;
  onPress: () => void;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, onPress }) => {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.imageContainer}>
        {recipe.imagePath ? (
          <Image source={{ uri: recipe.imagePath }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="restaurant-outline" size={32} color={colors.textMuted} />
          </View>
        )}
      </View>
      
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>{recipe.name}</Text>
        
        <View style={styles.detailsRow}>
          <View style={styles.detail}>
            <Ionicons name="list-outline" size={14} color={colors.textMuted} />
            <Text style={styles.detailText}>
              {recipe.ingredients.length} ingredients
            </Text>
          </View>
          
          {recipe.totalCost > 0 && (
            <View style={styles.detail}>
              <Ionicons name="pricetag-outline" size={14} color={colors.textMuted} />
              <Text style={styles.detailText}>
                ₹{formatNumber(recipe.totalCost)}
              </Text>
            </View>
          )}
        </View>
      </View>
      
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.purpleSmall,
  },
  imageContainer: {
    marginRight: spacing.md,
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.sm,
  },
  imagePlaceholder: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 13,
    color: colors.textMuted,
  },
});

export default RecipeCard;
