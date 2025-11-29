// Type definitions for ArtisanStock

export interface User {
  id: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
}

export interface InventoryItem {
  id?: number;
  userId: string;
  name: string;
  qty: number;
  unit: string;
  lowStockThreshold: number | null;
  expiry: string | null; // ISO date string
  imagePath: string | null;
  supplierId: number | null;
  cost: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Recipe {
  id?: number;
  userId: string;
  name: string;
  imagePath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecipeIngredient {
  id?: number;
  recipeId: number;
  inventoryId: number;
  amountNeeded: number;
  // Joined fields (for display)
  ingredientName?: string;
  ingredientUnit?: string;
  availableQty?: number;
}

export interface RecipeWithIngredients extends Recipe {
  ingredients: RecipeIngredient[];
  totalCost: number;
}

export interface Supplier {
  id?: number;
  userId: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = 'PRODUCTION' | 'SALE' | 'PURCHASE' | 'ADJUSTMENT';

export interface Transaction {
  id?: number;
  userId: string;
  type: TransactionType;
  timestamp: number;
  payload: string; // JSON string
  createdAt: string;
}

export interface TransactionPayload {
  // For PRODUCTION
  recipeId?: number;
  recipeName?: string;
  quantityProduced?: number;
  ingredientsUsed?: { inventoryId: number; name: string; qty: number }[];
  
  // For PURCHASE
  inventoryId?: number;
  itemName?: string;
  quantityPurchased?: number;
  cost?: number;
  supplierId?: number;
  supplierName?: string;
  
  // For SALE
  quantitySold?: number;
  revenue?: number;
  
  // For ADJUSTMENT
  reason?: string;
  previousQty?: number;
  newQty?: number;
}

// Navigation types
export type RootStackParamList = {
  Login: undefined;
  MainTabs: undefined;
  InventoryList: undefined;
  InventoryDetail: { itemId: number };
  InventoryForm: { itemId?: number };
  RecipeList: undefined;
  RecipeDetail: { recipeId: number };
  RecipeForm: { recipeId?: number };
  SupplierList: undefined;
  SupplierDetail: { supplierId: number };
  SupplierForm: { supplierId?: number };
  MoreMenu: undefined;
  Purchase: undefined;
  PrepPlanner: undefined;
  Settings: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Inventory: undefined;
  Recipes: undefined;
  Production: undefined;
  More: undefined;
};

export type MoreStackParamList = {
  MoreMenu: undefined;
  Suppliers: undefined;
  Purchase: undefined;
  PrepPlanner: undefined;
  Settings: undefined;
};

// Prep Planner types
export interface PlannedRecipe {
  recipeId: number;
  recipeName: string;
  quantity: number;
}

export interface IngredientRequirement {
  inventoryId: number;
  name: string;
  unit: string;
  required: number;
  available: number;
  shortage: number;
}

// Filter types for inventory
export type InventoryFilter = 'all' | 'low-stock' | 'expiring';
