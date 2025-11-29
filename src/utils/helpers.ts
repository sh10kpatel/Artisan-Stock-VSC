// Utility functions for ArtisanStock

/**
 * Round a number to 2 decimal places
 * Prevents floating point errors like 0.60000000000001
 */
export const roundToTwo = (num: number): number => {
  return Math.round(num * 100) / 100;
};

/**
 * Format a number for display (2 decimal places, removes trailing zeros)
 */
export const formatNumber = (num: number): string => {
  const rounded = roundToTwo(num);
  return rounded.toString();
};

/**
 * Format currency (simple, no symbol)
 */
export const formatCurrency = (amount: number): string => {
  return roundToTwo(amount).toFixed(2);
};

/**
 * Get current ISO timestamp
 */
export const getCurrentTimestamp = (): string => {
  return new Date().toISOString();
};

/**
 * Get current Unix timestamp (milliseconds)
 */
export const getCurrentUnixTimestamp = (): number => {
  return Date.now();
};

/**
 * Format date for display
 */
export const formatDate = (dateString: string | null): string => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Format date for input (YYYY-MM-DD)
 */
export const formatDateForInput = (dateString: string | null): string => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toISOString().split('T')[0];
};

/**
 * Check if date is expiring soon (within days)
 */
export const isExpiringSoon = (expiryDate: string | null, days: number = 7): boolean => {
  if (!expiryDate) return false;
  const expiry = new Date(expiryDate);
  const now = new Date();
  const diffTime = expiry.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= days;
};

/**
 * Check if date is expired
 */
export const isExpired = (expiryDate: string | null): boolean => {
  if (!expiryDate) return false;
  const expiry = new Date(expiryDate);
  const now = new Date();
  return expiry < now;
};

/**
 * Get days until expiry
 */
export const getDaysUntilExpiry = (expiryDate: string | null): number | null => {
  if (!expiryDate) return null;
  const expiry = new Date(expiryDate);
  const now = new Date();
  const diffTime = expiry.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Check if item is low on stock
 */
export const isLowStock = (qty: number, threshold: number | null): boolean => {
  if (threshold === null) return false;
  return qty <= threshold;
};

/**
 * Generate a simple unique ID (for local use before DB insert)
 */
export const generateTempId = (): string => {
  return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
};

/**
 * Capitalize first letter
 */
export const capitalize = (text: string): string => {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

/**
 * Unit options for inventory items
 */
export const UNIT_OPTIONS = [
  'kg',
  'g',
  'L',
  'ml',
  'pcs',
  'dozen',
  'box',
  'pack',
  'bag',
  'bottle',
  'can',
  'jar',
  'cup',
  'tbsp',
  'tsp',
  'oz',
  'lb',
];

/**
 * Default low stock threshold
 */
export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

/**
 * Days to consider as "expiring soon"
 */
export const EXPIRY_WARNING_DAYS = 7;
