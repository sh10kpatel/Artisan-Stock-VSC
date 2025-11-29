// Transactions CRUD operations for ArtisanStock

import { getDatabase } from './init';
import { Transaction, TransactionType, TransactionPayload } from '../types';
import { getCurrentTimestamp, getCurrentUnixTimestamp, roundToTwo } from '../utils/helpers';
import { adjustInventoryQuantity, getInventoryItem } from './inventory';
import { getRecipeIngredients, getRecipe } from './recipes';

/**
 * Get all transactions for a user
 */
export const getTransactions = async (userId: string, limit?: number): Promise<Transaction[]> => {
  const db = await getDatabase();
  let query = 'SELECT * FROM transactions WHERE userId = ? ORDER BY timestamp DESC';
  const params: any[] = [userId];
  
  if (limit) {
    query += ' LIMIT ?';
    params.push(limit);
  }
  
  const result = await db.getAllAsync<Transaction>(query, params);
  return result;
};

/**
 * Get transactions by type
 */
export const getTransactionsByType = async (
  userId: string,
  type: TransactionType,
  limit?: number
): Promise<Transaction[]> => {
  const db = await getDatabase();
  let query = 'SELECT * FROM transactions WHERE userId = ? AND type = ? ORDER BY timestamp DESC';
  const params: any[] = [userId, type];
  
  if (limit) {
    query += ' LIMIT ?';
    params.push(limit);
  }
  
  const result = await db.getAllAsync<Transaction>(query, params);
  return result;
};

/**
 * Get a single transaction by ID
 */
export const getTransaction = async (id: number): Promise<Transaction | null> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<Transaction>(
    'SELECT * FROM transactions WHERE id = ?',
    [id]
  );
  return result || null;
};

/**
 * Add a transaction
 */
export const addTransaction = async (
  userId: string,
  type: TransactionType,
  payload: TransactionPayload
): Promise<number> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  const timestamp = getCurrentUnixTimestamp();
  
  const result = await db.runAsync(
    `INSERT INTO transactions (userId, type, timestamp, payload, createdAt)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, type, timestamp, JSON.stringify(payload), now]
  );
  
  return result.lastInsertRowId;
};

/**
 * Execute a production operation
 * - Deducts ingredients from inventory
 * - Logs a PRODUCTION transaction
 * @returns Transaction ID
 */
export const executeProduction = async (
  userId: string,
  recipeId: number,
  quantity: number
): Promise<number> => {
  const db = await getDatabase();
  
  // Get recipe details
  const recipe = await getRecipe(recipeId);
  if (!recipe) {
    throw new Error('Recipe not found');
  }
  
  // Get recipe ingredients
  const ingredients = await getRecipeIngredients(recipeId);
  if (ingredients.length === 0) {
    throw new Error('Recipe has no ingredients');
  }
  
  // Verify all ingredients are available and deduct
  const ingredientsUsed: { inventoryId: number; name: string; qty: number }[] = [];
  
  for (const ing of ingredients) {
    const item = await getInventoryItem(ing.inventoryId);
    if (!item) {
      throw new Error(`Ingredient not found: ${ing.ingredientName}`);
    }
    
    const requiredQty = roundToTwo(ing.amountNeeded * quantity);
    if (item.qty < requiredQty) {
      throw new Error(`Insufficient ${ing.ingredientName}: need ${requiredQty} ${ing.ingredientUnit}, have ${item.qty}`);
    }
    
    // Deduct from inventory
    await adjustInventoryQuantity(ing.inventoryId, -requiredQty);
    
    ingredientsUsed.push({
      inventoryId: ing.inventoryId,
      name: ing.ingredientName || item.name,
      qty: requiredQty,
    });
  }
  
  // Log the transaction
  const payload: TransactionPayload = {
    recipeId,
    recipeName: recipe.name,
    quantityProduced: roundToTwo(quantity),
    ingredientsUsed,
  };
  
  const transactionId = await addTransaction(userId, 'PRODUCTION', payload);
  return transactionId;
};

/**
 * Execute a purchase/restock operation
 * - Increases inventory quantity
 * - Logs a PURCHASE transaction
 * @returns Transaction ID
 */
export const executePurchase = async (
  userId: string,
  inventoryId: number,
  quantity: number,
  cost?: number,
  supplierId?: number,
  supplierName?: string
): Promise<number> => {
  // Get inventory item
  const item = await getInventoryItem(inventoryId);
  if (!item) {
    throw new Error('Inventory item not found');
  }
  
  // Increase inventory
  await adjustInventoryQuantity(inventoryId, roundToTwo(quantity));
  
  // Log the transaction
  const payload: TransactionPayload = {
    inventoryId,
    itemName: item.name,
    quantityPurchased: roundToTwo(quantity),
    cost: cost ? roundToTwo(cost) : undefined,
    supplierId,
    supplierName,
  };
  
  const transactionId = await addTransaction(userId, 'PURCHASE', payload);
  return transactionId;
};

/**
 * Execute an adjustment operation
 * - Updates inventory quantity directly
 * - Logs an ADJUSTMENT transaction
 * @returns Transaction ID
 */
export const executeAdjustment = async (
  userId: string,
  inventoryId: number,
  newQty: number,
  reason: string
): Promise<number> => {
  const db = await getDatabase();
  
  // Get current item
  const item = await getInventoryItem(inventoryId);
  if (!item) {
    throw new Error('Inventory item not found');
  }
  
  const previousQty = roundToTwo(item.qty);
  const adjustedQty = roundToTwo(newQty);
  
  // Update inventory
  await db.runAsync(
    'UPDATE inventory SET qty = ?, updatedAt = ? WHERE id = ?',
    [adjustedQty, getCurrentTimestamp(), inventoryId]
  );
  
  // Log the transaction
  const payload: TransactionPayload = {
    inventoryId,
    itemName: item.name,
    reason,
    previousQty,
    newQty: adjustedQty,
  };
  
  const transactionId = await addTransaction(userId, 'ADJUSTMENT', payload);
  return transactionId;
};

/**
 * Get transaction count for a user
 */
export const getTransactionCount = async (userId: string): Promise<number> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM transactions WHERE userId = ?',
    [userId]
  );
  return result?.count || 0;
};

/**
 * Get recent transactions (last N days)
 */
export const getRecentTransactions = async (
  userId: string,
  days: number = 7,
  limit: number = 50
): Promise<Transaction[]> => {
  const db = await getDatabase();
  const cutoffTime = Date.now() - days * 24 * 60 * 60 * 1000;
  
  const result = await db.getAllAsync<Transaction>(
    `SELECT * FROM transactions 
     WHERE userId = ? AND timestamp >= ?
     ORDER BY timestamp DESC
     LIMIT ?`,
    [userId, cutoffTime, limit]
  );
  
  return result;
};

/**
 * Get purchase history for a supplier
 */
export const getPurchasesBySupplier = async (
  userId: string,
  supplierId: number
): Promise<Transaction[]> => {
  const db = await getDatabase();
  
  const result = await db.getAllAsync<Transaction>(
    `SELECT * FROM transactions 
     WHERE userId = ? AND type = 'PURCHASE'
     ORDER BY timestamp DESC`,
    [userId]
  );
  
  // Filter by supplierId in payload
  return result.filter(t => {
    try {
      const payload = JSON.parse(t.payload) as TransactionPayload;
      return payload.supplierId === supplierId;
    } catch {
      return false;
    }
  });
};
