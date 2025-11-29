// Recipes CRUD operations for ArtisanStock

import { getDatabase } from './init';
import { Recipe, RecipeIngredient, RecipeWithIngredients } from '../types';
import { roundToTwo, getCurrentTimestamp } from '../utils/helpers';

/**
 * Get all recipes for a user
 */
export const getRecipes = async (userId: string): Promise<Recipe[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<Recipe>(
    'SELECT * FROM recipes WHERE userId = ? ORDER BY name ASC',
    [userId]
  );
  return result;
};

/**
 * Get a single recipe by ID
 */
export const getRecipe = async (id: number): Promise<Recipe | null> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<Recipe>(
    'SELECT * FROM recipes WHERE id = ?',
    [id]
  );
  return result || null;
};

/**
 * Get recipe with all its ingredients
 */
export const getRecipeWithIngredients = async (recipeId: number): Promise<RecipeWithIngredients | null> => {
  const db = await getDatabase();
  
  // Get the recipe
  const recipe = await db.getFirstAsync<Recipe>(
    'SELECT * FROM recipes WHERE id = ?',
    [recipeId]
  );
  
  if (!recipe) return null;
  
  // Get ingredients with inventory details
  const ingredients = await db.getAllAsync<RecipeIngredient & { ingredientName: string; ingredientUnit: string; availableQty: number; cost: number | null }>(
    `SELECT 
      ri.id,
      ri.recipeId,
      ri.inventoryId,
      ri.amountNeeded,
      i.name as ingredientName,
      i.unit as ingredientUnit,
      i.qty as availableQty,
      i.cost
     FROM recipe_ingredients ri
     JOIN inventory i ON ri.inventoryId = i.id
     WHERE ri.recipeId = ?`,
    [recipeId]
  );
  
  // Calculate total cost
  let totalCost = 0;
  for (const ing of ingredients) {
    if (ing.cost !== null) {
      totalCost += roundToTwo(ing.amountNeeded * ing.cost);
    }
  }
  
  return {
    ...recipe,
    ingredients: ingredients.map(ing => ({
      id: ing.id,
      recipeId: ing.recipeId,
      inventoryId: ing.inventoryId,
      amountNeeded: roundToTwo(ing.amountNeeded),
      ingredientName: ing.ingredientName,
      ingredientUnit: ing.ingredientUnit,
      availableQty: roundToTwo(ing.availableQty),
    })),
    totalCost: roundToTwo(totalCost),
  };
};

/**
 * Get all recipes with their ingredients and costs
 */
export const getRecipesWithIngredients = async (userId: string): Promise<RecipeWithIngredients[]> => {
  const recipes = await getRecipes(userId);
  const result: RecipeWithIngredients[] = [];
  
  for (const recipe of recipes) {
    const recipeWithIngredients = await getRecipeWithIngredients(recipe.id!);
    if (recipeWithIngredients) {
      result.push(recipeWithIngredients);
    }
  }
  
  return result;
};

/**
 * Add a new recipe
 */
export const addRecipe = async (
  userId: string,
  recipe: { name: string; imagePath?: string | null }
): Promise<number> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  
  const result = await db.runAsync(
    `INSERT INTO recipes (userId, name, imagePath, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, recipe.name, recipe.imagePath || null, now, now]
  );
  
  return result.lastInsertRowId;
};

/**
 * Update a recipe
 */
export const updateRecipe = async (
  id: number,
  recipe: { name?: string; imagePath?: string | null }
): Promise<void> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  
  const updates: string[] = [];
  const values: any[] = [];
  
  if (recipe.name !== undefined) {
    updates.push('name = ?');
    values.push(recipe.name);
  }
  if (recipe.imagePath !== undefined) {
    updates.push('imagePath = ?');
    values.push(recipe.imagePath);
  }
  
  updates.push('updatedAt = ?');
  values.push(now);
  values.push(id);
  
  await db.runAsync(
    `UPDATE recipes SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
};

/**
 * Delete a recipe (cascade deletes ingredients)
 */
export const deleteRecipe = async (id: number): Promise<void> => {
  const db = await getDatabase();
  // Recipe ingredients will be cascade deleted due to foreign key
  await db.runAsync('DELETE FROM recipes WHERE id = ?', [id]);
};

/**
 * Get recipe ingredients
 */
export const getRecipeIngredients = async (recipeId: number): Promise<RecipeIngredient[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<RecipeIngredient & { ingredientName: string; ingredientUnit: string; availableQty: number }>(
    `SELECT 
      ri.id,
      ri.recipeId,
      ri.inventoryId,
      ri.amountNeeded,
      i.name as ingredientName,
      i.unit as ingredientUnit,
      i.qty as availableQty
     FROM recipe_ingredients ri
     JOIN inventory i ON ri.inventoryId = i.id
     WHERE ri.recipeId = ?`,
    [recipeId]
  );
  
  return result.map(r => ({
    ...r,
    amountNeeded: roundToTwo(r.amountNeeded),
    availableQty: roundToTwo(r.availableQty),
  }));
};

/**
 * Add an ingredient to a recipe
 */
export const addRecipeIngredient = async (
  recipeId: number,
  inventoryId: number,
  amountNeeded: number
): Promise<number> => {
  const db = await getDatabase();
  
  const result = await db.runAsync(
    `INSERT INTO recipe_ingredients (recipeId, inventoryId, amountNeeded)
     VALUES (?, ?, ?)`,
    [recipeId, inventoryId, roundToTwo(amountNeeded)]
  );
  
  return result.lastInsertRowId;
};

/**
 * Update a recipe ingredient amount
 */
export const updateRecipeIngredient = async (
  id: number,
  amountNeeded: number
): Promise<void> => {
  const db = await getDatabase();
  
  await db.runAsync(
    'UPDATE recipe_ingredients SET amountNeeded = ? WHERE id = ?',
    [roundToTwo(amountNeeded), id]
  );
};

/**
 * Remove an ingredient from a recipe
 */
export const removeRecipeIngredient = async (id: number): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recipe_ingredients WHERE id = ?', [id]);
};

/**
 * Clear all ingredients from a recipe
 */
export const clearRecipeIngredients = async (recipeId: number): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recipe_ingredients WHERE recipeId = ?', [recipeId]);
};

/**
 * Set recipe ingredients (replace all)
 */
export const setRecipeIngredients = async (
  recipeId: number,
  ingredients: { inventoryId: number; amountNeeded: number }[]
): Promise<void> => {
  const db = await getDatabase();
  
  // Clear existing ingredients
  await clearRecipeIngredients(recipeId);
  
  // Add new ingredients
  for (const ing of ingredients) {
    await addRecipeIngredient(recipeId, ing.inventoryId, ing.amountNeeded);
  }
};

/**
 * Check if a recipe can be produced with current inventory
 * @returns Object with canProduce boolean and missing ingredients list
 */
export const checkRecipeAvailability = async (
  recipeId: number,
  quantity: number = 1
): Promise<{
  canProduce: boolean;
  ingredients: {
    inventoryId: number;
    name: string;
    unit: string;
    required: number;
    available: number;
    sufficient: boolean;
  }[];
}> => {
  const db = await getDatabase();
  
  const ingredients = await db.getAllAsync<{
    inventoryId: number;
    amountNeeded: number;
    name: string;
    unit: string;
    qty: number;
  }>(
    `SELECT 
      ri.inventoryId,
      ri.amountNeeded,
      i.name,
      i.unit,
      i.qty
     FROM recipe_ingredients ri
     JOIN inventory i ON ri.inventoryId = i.id
     WHERE ri.recipeId = ?`,
    [recipeId]
  );
  
  let canProduce = true;
  const result = ingredients.map(ing => {
    const required = roundToTwo(ing.amountNeeded * quantity);
    const available = roundToTwo(ing.qty);
    const sufficient = available >= required;
    
    if (!sufficient) canProduce = false;
    
    return {
      inventoryId: ing.inventoryId,
      name: ing.name,
      unit: ing.unit,
      required,
      available,
      sufficient,
    };
  });
  
  return { canProduce, ingredients: result };
};

/**
 * Calculate total cost for producing a recipe
 */
export const calculateRecipeCost = async (recipeId: number, quantity: number = 1): Promise<number> => {
  const db = await getDatabase();
  
  const result = await db.getFirstAsync<{ totalCost: number }>(
    `SELECT SUM(ri.amountNeeded * COALESCE(i.cost, 0) * ?) as totalCost
     FROM recipe_ingredients ri
     JOIN inventory i ON ri.inventoryId = i.id
     WHERE ri.recipeId = ?`,
    [quantity, recipeId]
  );
  
  return roundToTwo(result?.totalCost || 0);
};

/**
 * Get recipe count for a user
 */
export const getRecipeCount = async (userId: string): Promise<number> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM recipes WHERE userId = ?',
    [userId]
  );
  return result?.count || 0;
};
