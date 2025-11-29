// Inventory CRUD operations for ArtisanStock

import { getDatabase } from './init';
import { InventoryItem } from '../types';
import { roundToTwo, getCurrentTimestamp } from '../utils/helpers';

/**
 * Get all inventory items for a user
 */
export const getInventoryItems = async (userId: string): Promise<InventoryItem[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<InventoryItem>(
    'SELECT * FROM inventory WHERE userId = ? ORDER BY name ASC',
    [userId]
  );
  return result;
};

/**
 * Get a single inventory item by ID
 */
export const getInventoryItem = async (id: number): Promise<InventoryItem | null> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<InventoryItem>(
    'SELECT * FROM inventory WHERE id = ?',
    [id]
  );
  return result || null;
};

/**
 * Get inventory items with low stock
 */
export const getLowStockItems = async (userId: string): Promise<InventoryItem[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<InventoryItem>(
    `SELECT * FROM inventory 
     WHERE userId = ? 
     AND lowStockThreshold IS NOT NULL 
     AND qty <= lowStockThreshold 
     ORDER BY qty ASC`,
    [userId]
  );
  return result;
};

/**
 * Get inventory items expiring within given days
 */
export const getExpiringItems = async (userId: string, days: number = 7): Promise<InventoryItem[]> => {
  const db = await getDatabase();
  const now = new Date();
  const futureDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  
  const result = await db.getAllAsync<InventoryItem>(
    `SELECT * FROM inventory 
     WHERE userId = ? 
     AND expiry IS NOT NULL 
     AND date(expiry) >= date('now')
     AND date(expiry) <= date(?)
     ORDER BY expiry ASC`,
    [userId, futureDate.toISOString()]
  );
  return result;
};

/**
 * Get expired inventory items
 */
export const getExpiredItems = async (userId: string): Promise<InventoryItem[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<InventoryItem>(
    `SELECT * FROM inventory 
     WHERE userId = ? 
     AND expiry IS NOT NULL 
     AND date(expiry) < date('now')
     ORDER BY expiry ASC`,
    [userId]
  );
  return result;
};

/**
 * Search inventory items by name
 */
export const searchInventoryItems = async (userId: string, query: string): Promise<InventoryItem[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<InventoryItem>(
    `SELECT * FROM inventory 
     WHERE userId = ? 
     AND name LIKE ?
     ORDER BY name ASC`,
    [userId, `%${query}%`]
  );
  return result;
};

/**
 * Add a new inventory item
 */
export const addInventoryItem = async (
  userId: string,
  item: Omit<InventoryItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<number> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  
  const result = await db.runAsync(
    `INSERT INTO inventory (userId, name, qty, unit, lowStockThreshold, expiry, imagePath, supplierId, cost, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      item.name,
      roundToTwo(item.qty),
      item.unit,
      item.lowStockThreshold !== null ? roundToTwo(item.lowStockThreshold) : null,
      item.expiry,
      item.imagePath,
      item.supplierId,
      item.cost !== null ? roundToTwo(item.cost) : null,
      now,
      now,
    ]
  );
  
  return result.lastInsertRowId;
};

/**
 * Update an existing inventory item
 */
export const updateInventoryItem = async (
  id: number,
  item: Partial<Omit<InventoryItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
): Promise<void> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  
  // Build dynamic update query
  const updates: string[] = [];
  const values: any[] = [];
  
  if (item.name !== undefined) {
    updates.push('name = ?');
    values.push(item.name);
  }
  if (item.qty !== undefined) {
    updates.push('qty = ?');
    values.push(roundToTwo(item.qty));
  }
  if (item.unit !== undefined) {
    updates.push('unit = ?');
    values.push(item.unit);
  }
  if (item.lowStockThreshold !== undefined) {
    updates.push('lowStockThreshold = ?');
    values.push(item.lowStockThreshold !== null ? roundToTwo(item.lowStockThreshold) : null);
  }
  if (item.expiry !== undefined) {
    updates.push('expiry = ?');
    values.push(item.expiry);
  }
  if (item.imagePath !== undefined) {
    updates.push('imagePath = ?');
    values.push(item.imagePath);
  }
  if (item.supplierId !== undefined) {
    updates.push('supplierId = ?');
    values.push(item.supplierId);
  }
  if (item.cost !== undefined) {
    updates.push('cost = ?');
    values.push(item.cost !== null ? roundToTwo(item.cost) : null);
  }
  
  updates.push('updatedAt = ?');
  values.push(now);
  values.push(id);
  
  await db.runAsync(
    `UPDATE inventory SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
};

/**
 * Update inventory quantity (for production/purchase operations)
 */
export const updateInventoryQuantity = async (id: number, newQty: number): Promise<void> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  
  await db.runAsync(
    'UPDATE inventory SET qty = ?, updatedAt = ? WHERE id = ?',
    [roundToTwo(newQty), now, id]
  );
};

/**
 * Adjust inventory quantity by delta (add or subtract)
 */
export const adjustInventoryQuantity = async (id: number, delta: number): Promise<void> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  
  await db.runAsync(
    'UPDATE inventory SET qty = ROUND(qty + ?, 2), updatedAt = ? WHERE id = ?',
    [roundToTwo(delta), now, id]
  );
};

/**
 * Delete an inventory item
 */
export const deleteInventoryItem = async (id: number): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM inventory WHERE id = ?', [id]);
};

/**
 * Get inventory items by supplier
 */
export const getInventoryBySupplier = async (supplierId: number): Promise<InventoryItem[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<InventoryItem>(
    'SELECT * FROM inventory WHERE supplierId = ? ORDER BY name ASC',
    [supplierId]
  );
  return result;
};

/**
 * Get inventory count for a user
 */
export const getInventoryCount = async (userId: string): Promise<number> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM inventory WHERE userId = ?',
    [userId]
  );
  return result?.count || 0;
};

/**
 * Get low stock count for a user
 */
export const getLowStockCount = async (userId: string): Promise<number> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM inventory 
     WHERE userId = ? 
     AND lowStockThreshold IS NOT NULL 
     AND qty <= lowStockThreshold`,
    [userId]
  );
  return result?.count || 0;
};

/**
 * Get expiring soon count for a user
 */
export const getExpiringCount = async (userId: string, days: number = 7): Promise<number> => {
  const db = await getDatabase();
  const futureDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  
  const result = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM inventory 
     WHERE userId = ? 
     AND expiry IS NOT NULL 
     AND date(expiry) >= date('now')
     AND date(expiry) <= date(?)`,
    [userId, futureDate.toISOString()]
  );
  return result?.count || 0;
};
