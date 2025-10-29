export type PlanType = 'basic' | 'standard' | 'premium';

export interface PlanFeatures {
  maxProducts: number;
  maxUsers: number;
  maxCustomers: number; // For ledger system
  analytics: boolean;
  advancedAnalytics: boolean;
  inventoryManagement: boolean;
  lowStockAlerts: boolean;
  salesReports: boolean;
  exportData: boolean;
  multipleLocations: boolean;
  customReports: boolean;
  emailSupport: boolean;
  prioritySupport: boolean;
  productPhotos: boolean;
  bulkImport: boolean;
  creditManagement: boolean; // Udhar tracking
  maxInventoryItems: number;
  hasLedgerSystem: boolean;
  canPrintReceipts: boolean;
  ledgerAccess: 'none' | 'readonly' | 'full';
}

export const PLAN_LIMITS: Record<PlanType, PlanFeatures> = {
  basic: {
    maxProducts: 50,
    maxUsers: 3,
    maxCustomers: 0, // No ledger access
    analytics: false,
    advancedAnalytics: false,
    inventoryManagement: false,
    lowStockAlerts: false,
    salesReports: true,
    exportData: false,
    multipleLocations: false,
    customReports: false,
    emailSupport: true,
    prioritySupport: false,
    productPhotos: true,
    bulkImport: false,
    creditManagement: false,
    maxInventoryItems: 0,
    hasLedgerSystem: false,
    canPrintReceipts: false,
    ledgerAccess: 'none',
  },
  standard: {
    maxProducts: 200,
    maxUsers: 10,
    maxCustomers: 200, // 200 customers max
    analytics: true,
    advancedAnalytics: false,
    inventoryManagement: true,
    lowStockAlerts: true,
    salesReports: true,
    exportData: true,
    multipleLocations: false,
    customReports: false,
    emailSupport: true,
    prioritySupport: false,
    productPhotos: true,
    bulkImport: true,
    creditManagement: true,
    maxInventoryItems: 30,
    hasLedgerSystem: true,
    canPrintReceipts: false, // Can view but not print
    ledgerAccess: 'readonly',
  },
  premium: {
    maxProducts: -1, // Unlimited
    maxUsers: -1, // Unlimited
    maxCustomers: -1, // Unlimited customers
    analytics: true,
    advancedAnalytics: true,
    inventoryManagement: true,
    lowStockAlerts: true,
    salesReports: true,
    exportData: true,
    multipleLocations: true,
    customReports: true,
    emailSupport: true,
    prioritySupport: true,
    productPhotos: true,
    bulkImport: true,
    creditManagement: true,
    maxInventoryItems: -1,
    hasLedgerSystem: true,
    canPrintReceipts: true, // Full access with printing
    ledgerAccess: 'full',
  },
};

export function getPlanFeatures(planType?: string): PlanFeatures {
  if (!planType) return PLAN_LIMITS.basic;
  return PLAN_LIMITS[planType as PlanType] || PLAN_LIMITS.basic;
}

export function canAccessFeature(planType: string | undefined, feature: keyof PlanFeatures): boolean {
  const features = getPlanFeatures(planType);
  return features[feature] === true || features[feature] === -1;
}

export function getFeatureLimit(planType: string | undefined, feature: keyof PlanFeatures): number {
  const features = getPlanFeatures(planType);
  return features[feature] as number;
}

export function hasReachedLimit(planType: string | undefined, feature: 'maxProducts' | 'maxUsers' | 'maxInventoryItems' | 'maxCustomers', currentCount: number): boolean {
  const limit = getFeatureLimit(planType, feature);
  if (limit === -1) return false;
  return currentCount >= limit;
}

export function getLedgerAccess(planType: string | undefined): 'none' | 'readonly' | 'full' {
  const features = getPlanFeatures(planType);
  return features.ledgerAccess;
}

export const PLAN_DETAILS = {
  basic: {
    name: 'Basic',
    price: 6999,
    color: 'blue',
    features: [
      'Up to 50 products',
      'Up to 3 users',
      'Product photos & descriptions',
      'Basic billing & invoicing',
      'Sales reports',
      'Email support',
    ],
    notIncluded: [
      'Analytics dashboard',
      'Inventory management',
      'Ledger system (Khata)',
      'Credit (Udhar) tracking',
      'Data export',
    ]
  },
  standard: {
    name: 'Standard',
    price: 9999,
    color: 'green',
    features: [
      'Up to 200 products',
      'Up to 10 users',
      'Up to 200 customers',
      'Everything in Basic',
      'Product photos & descriptions',
      'Analytics dashboard',
      'Inventory management (30 items)',
      'Low stock alerts',
      'Ledger system (Khata) - Read only',
      'Credit (Udhar) tracking',
      'Bulk import',
      'Data export',
    ],
    notIncluded: [
      'Advanced analytics',
      'Unlimited inventory items',
      'Unlimited customers',
      'Print receipts from ledger',
      'Multiple locations',
      'Custom reports',
    ]
  },
  premium: {
    name: 'Premium',
    price: 13999,
    color: 'purple',
    features: [
      'Unlimited products',
      'Unlimited users',
      'Unlimited customers',
      'Everything in Standard',
      'Product photos & descriptions',
      'Advanced analytics & forecasting',
      'Unlimited inventory management',
      'Full ledger system (Khata)',
      'Print receipts from ledger',
      'Credit (Udhar) tracking',
      'Custom reports',
    ],
    notIncluded: []
  },
};