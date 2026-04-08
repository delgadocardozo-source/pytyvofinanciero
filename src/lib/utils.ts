

import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Account, Transaction } from './types';
import { Timestamp } from 'firebase/firestore';


export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency?: 'PYG' | 'USD' | null) {
  if (typeof amount !== 'number') {
    amount = 0;
  }
  
  const finalCurrency = currency || 'PYG';

  const options: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: finalCurrency,
    minimumFractionDigits: finalCurrency === 'PYG' ? 0 : 2,
    maximumFractionDigits: finalCurrency === 'PYG' ? 0 : 2,
  };

  const locale = finalCurrency === 'PYG' ? 'es-PY' : 'en-US';

  return new Intl.NumberFormat(locale, options).format(amount);
}

const getDateFromTransaction = (t: Transaction): Date => {
    if (t.date instanceof Date) {
        return t.date;
    }
    if (t.date && typeof (t.date as any).toDate === 'function') { // Firestore Timestamp
        return (t.date as Timestamp).toDate();
    }
    if (typeof t.date === 'string') {
        return new Date(t.date);
    }
    // Fallback for serverTimestamp() before it's resolved, or any other case
    return new Date(); 
};

/**
 * Calculates the current balance of a single account based on its initial balance and a list of all transactions.
 * This is the single source of truth for balance calculations across the app.
 * @param account The account to calculate the balance for.
 * @param transactions An array of all transactions.
 * @returns The calculated current balance.
 */
export const calculateBalance = (account: Account, transactions: Transaction[]): number => {
    
    // Sort transactions by date to ensure chronological processing
    const sortedTransactions = [...transactions].sort((a, b) => 
        getDateFromTransaction(a).getTime() - getDateFromTransaction(b).getTime()
    );

    return sortedTransactions.reduce((balance, t) => {
        const transactionAmount = t.amount || 0;
        const transactionCurrency = t.currency || 'PYG';
        
        if (account.currency !== transactionCurrency) {
            return balance;
        }

        if (t.type === 'Ingreso' && t.accountId === account.id) {
            return balance + transactionAmount;
        }
        if (t.type === 'Gasto' && t.accountId === account.id) {
            return balance - transactionAmount;
        }
        if (t.type === 'Transferencia') {
            if (t.sourceAccountId === account.id) {
                return balance - transactionAmount;
            }
            if (t.destinationAccountId === account.id) {
                return balance + transactionAmount;
            }
        }
        
        return balance;
    }, account.balance);
};

