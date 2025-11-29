// App Store - Zustand store for app-wide state

import { create } from 'zustand';
import { InventoryItem, Recipe, Supplier, Transaction, InventoryFilter } from '../types';
import {
  getInventoryItems,
  getLowStockItems,
  getExpiringItems,
  getInventoryCount,
  getLowStockCount,
  getExpiringCount,
} from '../database/inventory';
import { getRecipes, getRecipeCount } from '../database/recipes';
import { getSuppliers, getSupplierCount } from '../database/suppliers';
import { getRecentTransactions } from '../database/transactions';

interface DashboardStats {
  totalItems: number;
  lowStockCount: number;
  expiringCount: number;
  recipeCount: number;
  supplierCount: number;
}

interface AppState {
  // Dashboard stats
  stats: DashboardStats;
  lowStockItems: InventoryItem[];
  expiringItems: InventoryItem[];
  recentTransactions: Transaction[];
  
  // Inventory state
  inventoryItems: InventoryItem[];
  inventoryFilter: InventoryFilter;
  inventorySearchQuery: string;
  
  // Recipes state
  recipes: Recipe[];
  
  // Suppliers state
  suppliers: Supplier[];
  
  // Loading states
  isLoadingStats: boolean;
  isLoadingInventory: boolean;
  isLoadingRecipes: boolean;
  isLoadingSuppliers: boolean;
  
  // Database initialized
  isDbInitialized: boolean;
  
  // Actions
  setDbInitialized: (initialized: boolean) => void;
  loadDashboardData: (userId: string) => Promise<void>;
  loadInventory: (userId: string) => Promise<void>;
  setInventoryFilter: (filter: InventoryFilter) => void;
  setInventorySearchQuery: (query: string) => void;
  loadRecipes: (userId: string) => Promise<void>;
  loadSuppliers: (userId: string) => Promise<void>;
  refreshAll: (userId: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  stats: {
    totalItems: 0,
    lowStockCount: 0,
    expiringCount: 0,
    recipeCount: 0,
    supplierCount: 0,
  },
  lowStockItems: [],
  expiringItems: [],
  recentTransactions: [],
  
  inventoryItems: [],
  inventoryFilter: 'all',
  inventorySearchQuery: '',
  
  recipes: [],
  suppliers: [],
  
  isLoadingStats: false,
  isLoadingInventory: false,
  isLoadingRecipes: false,
  isLoadingSuppliers: false,
  
  isDbInitialized: false,
  
  // Actions
  setDbInitialized: (initialized: boolean) => {
    set({ isDbInitialized: initialized });
  },
  
  loadDashboardData: async (userId: string) => {
    try {
      set({ isLoadingStats: true });
      
      const [
        totalItems,
        lowStockCount,
        expiringCount,
        recipeCount,
        supplierCount,
        lowStockItems,
        expiringItems,
        recentTransactions,
      ] = await Promise.all([
        getInventoryCount(userId),
        getLowStockCount(userId),
        getExpiringCount(userId),
        getRecipeCount(userId),
        getSupplierCount(userId),
        getLowStockItems(userId),
        getExpiringItems(userId),
        getRecentTransactions(userId, 7, 10),
      ]);
      
      set({
        stats: {
          totalItems,
          lowStockCount,
          expiringCount,
          recipeCount,
          supplierCount,
        },
        lowStockItems,
        expiringItems,
        recentTransactions,
        isLoadingStats: false,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      set({ isLoadingStats: false });
    }
  },
  
  loadInventory: async (userId: string) => {
    try {
      set({ isLoadingInventory: true });
      
      const filter = get().inventoryFilter;
      let items: InventoryItem[];
      
      switch (filter) {
        case 'low-stock':
          items = await getLowStockItems(userId);
          break;
        case 'expiring':
          items = await getExpiringItems(userId);
          break;
        default:
          items = await getInventoryItems(userId);
      }
      
      set({
        inventoryItems: items,
        isLoadingInventory: false,
      });
    } catch (error) {
      console.error('Error loading inventory:', error);
      set({ isLoadingInventory: false });
    }
  },
  
  setInventoryFilter: (filter: InventoryFilter) => {
    set({ inventoryFilter: filter });
  },
  
  setInventorySearchQuery: (query: string) => {
    set({ inventorySearchQuery: query });
  },
  
  loadRecipes: async (userId: string) => {
    try {
      set({ isLoadingRecipes: true });
      const recipes = await getRecipes(userId);
      set({
        recipes,
        isLoadingRecipes: false,
      });
    } catch (error) {
      console.error('Error loading recipes:', error);
      set({ isLoadingRecipes: false });
    }
  },
  
  loadSuppliers: async (userId: string) => {
    try {
      set({ isLoadingSuppliers: true });
      const suppliers = await getSuppliers(userId);
      set({
        suppliers,
        isLoadingSuppliers: false,
      });
    } catch (error) {
      console.error('Error loading suppliers:', error);
      set({ isLoadingSuppliers: false });
    }
  },
  
  refreshAll: async (userId: string) => {
    await Promise.all([
      get().loadDashboardData(userId),
      get().loadInventory(userId),
      get().loadRecipes(userId),
      get().loadSuppliers(userId),
    ]);
  },
}));
