// SQLite Database Initialization for ArtisanStock

import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

// Database version - increment when schema changes
const DB_VERSION = 1;

/**
 * Get the database instance (singleton)
 */
export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  
  db = await SQLite.openDatabaseAsync('artisanstock.db');
  return db;
};

/**
 * Initialize the database with all required tables
 */
export const initDatabase = async (): Promise<void> => {
  const database = await getDatabase();
  
  // Drop existing tables to ensure clean schema (development only)
  // Remove this in production if you want to preserve data
  await database.execAsync(`
    DROP TABLE IF EXISTS recipe_ingredients;
    DROP TABLE IF EXISTS transactions;
    DROP TABLE IF EXISTS recipes;
    DROP TABLE IF EXISTS suppliers;
    DROP TABLE IF EXISTS inventory;
  `);
  
  // Create all tables in a single transaction
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    
    -- Inventory table
    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      qty REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'pcs',
      lowStockThreshold REAL,
      expiry TEXT,
      imagePath TEXT,
      supplierId INTEGER,
      cost REAL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    
    -- Recipes table
    CREATE TABLE IF NOT EXISTS recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      imagePath TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    
    -- Recipe ingredients table (junction table)
    CREATE TABLE IF NOT EXISTS recipe_ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipeId INTEGER NOT NULL,
      inventoryId INTEGER NOT NULL,
      amountNeeded REAL NOT NULL,
      FOREIGN KEY (recipeId) REFERENCES recipes(id) ON DELETE CASCADE,
      FOREIGN KEY (inventoryId) REFERENCES inventory(id) ON DELETE CASCADE
    );
    
    -- Suppliers table
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      notes TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    
    -- Transactions table
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT NOT NULL,
      type TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      payload TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
    
    -- Create indexes for better query performance
    CREATE INDEX IF NOT EXISTS idx_inventory_userId ON inventory(userId);
    CREATE INDEX IF NOT EXISTS idx_inventory_expiry ON inventory(expiry);
    CREATE INDEX IF NOT EXISTS idx_recipes_userId ON recipes(userId);
    CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipeId ON recipe_ingredients(recipeId);
    CREATE INDEX IF NOT EXISTS idx_suppliers_userId ON suppliers(userId);
    CREATE INDEX IF NOT EXISTS idx_transactions_userId ON transactions(userId);
    CREATE INDEX IF NOT EXISTS idx_transactions_timestamp ON transactions(timestamp);
  `);
  
  console.log('Database initialized successfully');
};

/**
 * Close the database connection
 */
export const closeDatabase = async (): Promise<void> => {
  if (db) {
    await db.closeAsync();
    db = null;
  }
};

/**
 * Reset the database (for testing/development)
 */
export const resetDatabase = async (): Promise<void> => {
  const database = await getDatabase();
  
  await database.execAsync(`
    DROP TABLE IF EXISTS recipe_ingredients;
    DROP TABLE IF EXISTS transactions;
    DROP TABLE IF EXISTS recipes;
    DROP TABLE IF EXISTS inventory;
    DROP TABLE IF EXISTS suppliers;
  `);
  
  await initDatabase();
};

/**
 * Clear all data for a specific user
 */
export const clearUserData = async (userId: string): Promise<void> => {
  const database = await getDatabase();
  
  // Delete in order respecting foreign keys
  await database.runAsync('DELETE FROM recipe_ingredients WHERE recipeId IN (SELECT id FROM recipes WHERE userId = ?)', [userId]);
  await database.runAsync('DELETE FROM transactions WHERE userId = ?', [userId]);
  await database.runAsync('DELETE FROM recipes WHERE userId = ?', [userId]);
  await database.runAsync('DELETE FROM inventory WHERE userId = ?', [userId]);
  await database.runAsync('DELETE FROM suppliers WHERE userId = ?', [userId]);
};
