export type UserRole = "owner" | "admin" | "member" | "viewer";
export type TransactionType = "income" | "expense" | "transfer" | "investment" | "dividend";
export type AccountType = "checking" | "savings" | "isa" | "irp" | "brokerage" | "cash" | "money-market" | "other";
export type InvestmentType = "korean-stock" | "us-stock" | "etf" | "retirement" | "other";
export type GoalType = "emergency-fund" | "home-fund" | "retirement" | "fire" | "custom";
export type InsuranceType = "life" | "health" | "auto" | "home" | "critical-illness" | "other";
export type ChecklistPeriod = "weekly" | "monthly" | "annual";
export type OperatingMode = "simple" | "standard" | "advanced";
export type Priority = "low" | "medium" | "high";
export type BudgetPeriod = "monthly" | "quarterly" | "annually";

export interface Member {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  joinedAt: number;
  isActive: boolean;
}

export interface Account {
  id: string;
  ownerId: string;
  accountName: string;
  institution: string;
  accountType: AccountType;
  currentBalance: number;
  currency: string;
  isActive: boolean;
  displayOrder: number;
  color: string;
  createdAt: number;
  updatedAt: number;
}

export interface Transaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  amount: number;
  currency: string;
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  cardId?: string;
  date: string;
  memo: string;
  tags: string[];
  source: "manual" | "csv" | "excel";
  createdAt: number;
  updatedAt: number;
}

export interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  color: string;
  icon: string;
  parentId?: string;
  isSystem: boolean;
  displayOrder: number;
}

export interface Budget {
  id: string;
  categoryId: string;
  amount: number;
  period: BudgetPeriod;
  year: number;
  month?: number;
  alertThreshold: number;
}

export interface Investment {
  id: string;
  ownerId: string;
  accountId: string;
  type: InvestmentType;
  name: string;
  currentValue: number;
  investedAmount: number;
  monthlyContribution: number;
  currency: "KRW" | "USD";
  notes: string;
  isActive: boolean;
  createdAt: number;
}

export interface Goal {
  id: string;
  type: GoalType;
  name: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  targetDate?: string;
  color: string;
  icon: string;
  isActive: boolean;
  priority: number;
}

export interface Insurance {
  id: string;
  ownerId: string;
  type: InsuranceType;
  provider: string;
  productName: string;
  insuredPerson: string;
  monthlyPremium: number;
  coverageType: string;
  policyStartDate: string;
  notes: string;
  isActive: boolean;
}

export interface Card {
  id: string;
  ownerId: string;
  cardName: string;
  issuer: string;
  spendingRequirement: number;
  currentSpend: number;
  statementDate: number;
  paymentDate: number;
  notes: string;
  color: string;
  isActive: boolean;
}

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  period: ChecklistPeriod;
  periodKey: string;
  assignedTo: string;
  dueDate?: string;
  priority: Priority;
  isCompleted: boolean;
  completedAt?: number;
  completedBy?: string;
  createdBy: string;
  createdAt: number;
  isTemplate: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  isPinned: boolean;
  expiresAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface MonthlySnapshot {
  id: string;
  year: number;
  month: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  cashAssets: number;
  investmentAssets: number;
  retirementAssets: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlySavings: number;
  savingsRate: number;
  investmentValue: number;
  dividendsReceived: number;
  createdAt: number;
}

export interface ModuleConfig {
  enabled: boolean;
}

export interface DashboardWidget {
  widgetId: string;
  visible: boolean;
  order: number;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  visible: boolean;
  order: number;
  requiredModule?: string;
  group?: string;
}

export interface AppConfig {
  site: {
    siteName: string;
    logoUrl?: string;
  };
  theme: {
    mode: "light" | "dark" | "system";
    primaryColor: string;
  };
  operatingMode: OperatingMode;
  beginnerMode: boolean;
  modules: {
    investments: ModuleConfig;
    insurance: ModuleConfig;
    cards: ModuleConfig;
    budgeting: ModuleConfig;
    goals: ModuleConfig;
    checklist: ModuleConfig;
    announcements: ModuleConfig;
    reports: ModuleConfig;
  };
  dashboard: {
    widgets: DashboardWidget[];
  };
  menu: {
    items: MenuItem[];
  };
}

export interface HouseholdProfile {
  householdId: string;
  householdName: string;
  createdAt: number;
  ownerId: string;
  currency: string;
  timezone: string;
  locale: string;
}

export interface FinancialSummary {
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  currentMonthIncome: number;
  currentMonthExpenses: number;
  currentMonthSavings: number;
  savingsRate: number;
  totalInvestmentValue: number;
  totalMonthlyInsurance: number;
  cashAndDeposits: number;
}
