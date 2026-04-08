
import type { Account, Budget, Transaction, SavingsGoal, FixedTransaction, Debt, UserData } from './types';

// This is now the template for a new user's data in Firestore.
export const initialUserData: UserData = {
    monthlyIncome: 3000000,
    accounts: [],
    budgets: [],
    transactions: [],
    savingsGoals: [],
    fixedTransactions: [],
    debts: [],
    multiCurrencyEnabled: false,
    exchangeRate: 7500,
    tourCompleted: false,
    // This field is only used on the client-side, not stored in DB
    loadingData: true,
};
