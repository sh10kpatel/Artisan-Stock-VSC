// Suppliers CRUD operations for ArtisanStock

import { getDatabase } from './init';
import { Supplier } from '../types';
import { getCurrentTimestamp } from '../utils/helpers';

/**
 * Get all suppliers for a user
 */
export const getSuppliers = async (userId: string): Promise<Supplier[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<Supplier>(
    'SELECT * FROM suppliers WHERE userId = ? ORDER BY name ASC',
    [userId]
  );
  return result;
};

/**
 * Get a single supplier by ID
 */
export const getSupplier = async (id: number): Promise<Supplier | null> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<Supplier>(
    'SELECT * FROM suppliers WHERE id = ?',
    [id]
  );
  return result || null;
};

/**
 * Search suppliers by name
 */
export const searchSuppliers = async (userId: string, query: string): Promise<Supplier[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<Supplier>(
    `SELECT * FROM suppliers 
     WHERE userId = ? 
     AND name LIKE ?
     ORDER BY name ASC`,
    [userId, `%${query}%`]
  );
  return result;
};

/**
 * Add a new supplier
 */
export const addSupplier = async (
  userId: string,
  supplier: Omit<Supplier, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<number> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  
  const result = await db.runAsync(
    `INSERT INTO suppliers (userId, name, phone, email, notes, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      supplier.name,
      supplier.phone,
      supplier.email,
      supplier.notes,
      now,
      now,
    ]
  );
  
  return result.lastInsertRowId;
};

/**
 * Update a supplier
 */
export const updateSupplier = async (
  id: number,
  supplier: Partial<Omit<Supplier, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
): Promise<void> => {
  const db = await getDatabase();
  const now = getCurrentTimestamp();
  
  const updates: string[] = [];
  const values: any[] = [];
  
  if (supplier.name !== undefined) {
    updates.push('name = ?');
    values.push(supplier.name);
  }
  if (supplier.phone !== undefined) {
    updates.push('phone = ?');
    values.push(supplier.phone);
  }
  if (supplier.email !== undefined) {
    updates.push('email = ?');
    values.push(supplier.email);
  }
  if (supplier.notes !== undefined) {
    updates.push('notes = ?');
    values.push(supplier.notes);
  }
  
  updates.push('updatedAt = ?');
  values.push(now);
  values.push(id);
  
  await db.runAsync(
    `UPDATE suppliers SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
};

/**
 * Delete a supplier
 */
export const deleteSupplier = async (id: number): Promise<void> => {
  const db = await getDatabase();
  
  // First, unlink inventory items from this supplier
  await db.runAsync(
    'UPDATE inventory SET supplierId = NULL WHERE supplierId = ?',
    [id]
  );
  
  // Then delete the supplier
  await db.runAsync('DELETE FROM suppliers WHERE id = ?', [id]);
};

/**
 * Get supplier count for a user
 */
export const getSupplierCount = async (userId: string): Promise<number> => {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM suppliers WHERE userId = ?',
    [userId]
  );
  return result?.count || 0;
};

/**
 * Get items supplied by a specific supplier
 */
export const getItemsBySupplier = async (supplierId: number): Promise<{ id: number; name: string; qty: number; unit: string }[]> => {
  const db = await getDatabase();
  const result = await db.getAllAsync<{ id: number; name: string; qty: number; unit: string }>(
    'SELECT id, name, qty, unit FROM inventory WHERE supplierId = ? ORDER BY name ASC',
    [supplierId]
  );
  return result;
};
