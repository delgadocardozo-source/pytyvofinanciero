

import { Timestamp, FieldValue } from 'firebase/firestore';

export type Account = {
  id: string;
  name: string;
  type: 'Billetera' | 'Cuenta Bancaria' | 'Tarjeta de Crédito';
  balance: number;
  currency: 'PYG' | 'USD';
};

export type Budget = {
  id: string;
  category: string;
  allocated: number;
  icon?: string;
};

export type Transaction = {
  id:string;
  description: string;
  amount: number;
  date: Date | Timestamp | FieldValue; // Allow Date object for client-side, and Firestore types for DB
  category: string; // Will be 'Transferencia' for transfers
  accountId: string; // For Ingreso/Gasto, this is the only account
  sourceAccountId?: string; // For Transferencia
  destinationAccountId?: string; // For Transferencia
  type: 'Ingreso' | 'Gasto' | 'Transferencia';
  fixedTransactionId?: string; // To link with a fixed transaction
  currency?: 'PYG' | 'USD';
};

export type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  annualInterestRate?: number;
};

export type FixedTransaction = {
  id: string;
  description: string;
  amount: number;
  dayOfMonth: number; // 1-31
  type: 'Gasto' | 'Ingreso';
  budgetId: string;
  accountId: string;
  currency?: 'PYG' | 'USD';
}

export type Debt = {
  id: string;
  name: string;
  type: 'Préstamo' | 'Tarjeta de Crédito';
  totalAmount: number; // For loans: total amount due. For CC: statement balance.
  monthlyPayment: number; // For loans: fixed monthly payment. For CC: minimum payment.
  interestRate?: number; // Annual interest rate
  accountId?: string; // To link a CC debt to its account
  currency?: 'PYG' | 'USD';
}

// Represents the data structure in Firestore
export interface UserData {
  accounts: Account[];
  budgets: Budget[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  fixedTransactions: FixedTransaction[];
  debts: Debt[];
  monthlyIncome: number;
  multiCurrencyEnabled: boolean;
  exchangeRate: number;
  tourCompleted: boolean;
  loadingData: boolean; // Client-side only
}

// More specific types for the financial assistant chat
export type ToolCallRequest = {
  id: string;
  name: string;
  args: Record<string, unknown>;
};

export type ToolCallResponse = {
  tool_request_id: string;
  result: Record<string, unknown> | { error: string };
};

export type MessageContent = string | ToolCallRequest[] | ToolCallResponse[];

// Type for the financial assistant chat
export type Message = {
    role: 'user' | 'assistant' | 'tool';
    content: MessageContent;
};

// Type for handling authentication form credentials
export type AuthCredentials = {
  email: string;
  password?: string;
  displayName?: string;
};
