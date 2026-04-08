
'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { 
    doc, getDoc, setDoc, onSnapshot, serverTimestamp,
    collection, query, writeBatch, getDocs, Timestamp, deleteField,
    type DocumentData, deleteDoc as fbDeleteDoc
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuth } from './auth-context';
import type { UserData, Account, Budget, Transaction, SavingsGoal, FixedTransaction, Debt } from '@/lib/types';
import { initialUserData } from '@/lib/data';
import { Loader2 } from 'lucide-react';
import { isEqual, cloneDeep } from 'lodash';
import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';


type PaymentPayload = {
    type: 'debt' | 'obligation';
    target: Debt | FixedTransaction;
    accountId: string;
    amount: number;
    date?: Date;
}

type TransactionPayload = Omit<Transaction, 'id' | 'date'> & { date?: Date };


interface DataContextType extends Omit<UserData, 'loadingData'>{
  loadingData: boolean;
  setLoadingData: (updater: boolean | ((prev: boolean) => boolean)) => void;
  setAccounts: (updater: Account[] | ((prev: Account[]) => Account[])) => void;
  setBudgets: (updater: Budget[] | ((prev: Budget[]) => Budget[])) => void;
  setTransactions: (updater: Transaction[] | ((prev: Transaction[]) => Transaction[])) => void;
  setSavingsGoals: (updater: SavingsGoal[] | ((prev: SavingsGoal[]) => SavingsGoal[])) => void;
  setFixedTransactions: (updater: FixedTransaction[] | ((prev: FixedTransaction[]) => FixedTransaction[])) => void;
  setDebts: (updater: Debt[] | ((prev: Debt[]) => Debt[])) => void;
  setMonthlyIncome: (updater: number | ((prev: number) => number)) => void;
  setMultiCurrencyEnabled: (updater: boolean | ((prev: boolean) => boolean)) => void;
  setExchangeRate: (updater: number | ((prev: number) => number)) => void;
  setTourCompleted: (updater: boolean | ((prev: boolean) => boolean)) => void;
  resetTour: () => void;
  handlePayment: (payload: PaymentPayload) => void;
  handleTransaction: (payload: TransactionPayload) => void;
  handleSavePlan: () => Promise<void>;
  updateDoc: (collection: keyof UserData | 'root', id: string, data: any) => Promise<void>;
  deleteDoc: (collection: keyof UserData, id: string) => Promise<void>;
}

export const useData = create<DataContextType>((set, get) => ({
    ...initialUserData,
    setLoadingData: (updater) => set(state => ({ loadingData: typeof updater === 'function' ? updater(state.loadingData) : updater })),
    setAccounts: (updater) => set(state => ({ accounts: typeof updater === 'function' ? updater(state.accounts) : updater })),
    setBudgets: (updater) => set(state => ({ budgets: typeof updater === 'function' ? updater(state.budgets) : updater })),
    setTransactions: (updater) => set(state => ({ transactions: typeof updater === 'function' ? updater(state.transactions) : updater })),
    setSavingsGoals: (updater) => set(state => ({ savingsGoals: typeof updater === 'function' ? updater(state.savingsGoals) : updater })),
    setFixedTransactions: (updater) => set(state => ({ fixedTransactions: typeof updater === 'function' ? updater(state.fixedTransactions) : updater })),
    setDebts: (updater) => set(state => ({ debts: typeof updater === 'function' ? updater(state.debts) : updater })),
    setMonthlyIncome: (updater) => set(state => ({ monthlyIncome: typeof updater === 'function' ? updater(state.monthlyIncome) : updater })),
    setMultiCurrencyEnabled: (updater) => set(state => ({ multiCurrencyEnabled: typeof updater === 'function' ? updater(state.multiCurrencyEnabled) : updater })),
    setExchangeRate: (updater) => set(state => ({ exchangeRate: typeof updater === 'function' ? updater(state.exchangeRate) : updater })),
    setTourCompleted: (updater) => set(state => ({ tourCompleted: typeof updater === 'function' ? updater(state.tourCompleted) : updater })),
    
    handleSavePlan: async () => {
        const user = auth.currentUser;
        if (!user) return;
        
        const state = get();
        const batch = writeBatch(db);
        const userDocRef = doc(db, 'users', user.uid);

        batch.update(userDocRef, {
            monthlyIncome: state.monthlyIncome,
            multiCurrencyEnabled: state.multiCurrencyEnabled,
            exchangeRate: state.exchangeRate,
            tourCompleted: state.tourCompleted
        });

        const saveCollection = async <T extends {id: string}>(collectionName: string, localData: T[]) => {
            const collRef = collection(userDocRef, collectionName);
            const snapshot = await getDocs(collRef);
            const firestoreIds = new Set(snapshot.docs.map(doc => doc.id));
            const localIds = new Set(localData.map(item => item.id));

            firestoreIds.forEach(id => {
                if (!localIds.has(id)) {
                    batch.delete(doc(collRef, id));
                }
            });

            localData.forEach(item => {
                batch.set(doc(collRef, item.id), item, { merge: true });
            });
        };

        await saveCollection('budgets', state.budgets);
        await saveCollection('fixedTransactions', state.fixedTransactions);
        
        try {
          await batch.commit();
        } catch (error) {
          console.error("Error saving plan:", error);
          throw error;
        }
    },
    resetTour: async () => {
        const user = auth.currentUser;
        if (!user) return;
        set({ tourCompleted: false });
        await get().updateDoc('root', user.uid, { tourCompleted: false });
    },
    updateDoc: async (collectionName, id, data) => {
        const user = auth.currentUser;
        if (!user) return;
        const docRef = collectionName === 'root' ? doc(db, 'users', id) : doc(db, `users/${user.uid}/${collectionName}`, id);
        return setDoc(docRef, data, { merge: true });
    },
    deleteDoc: async (collectionName, id) => {
        const user = auth.currentUser;
        if (!user) return;
        const docRef = doc(db, `users/${user.uid}/${collectionName}`, id);
        return fbDeleteDoc(docRef);
    },
    handleTransaction: async (payload) => {
        const user = auth.currentUser;
        if (!user) return;
        const newTransaction: Transaction = {
          ...payload,
          id: uuidv4(),
          date: payload.date || serverTimestamp(),
        };
        try {
            await get().updateDoc('transactions', newTransaction.id, newTransaction);
        } catch (error) {
            console.error("Error adding transaction:", error);
        }
    },
    handlePayment: async (payload) => {
        const user = auth.currentUser;
        if (!user) return;
        const { type, target, accountId, amount, date } = payload;
        const { accounts, debts } = get();
        const sourceAccount = accounts.find(acc => acc.id === accountId);
        if (!sourceAccount) return;

        const batch = writeBatch(db);
        const userDocRef = doc(db, 'users', user.uid);
        
        if (type === 'debt') {
            const debt = target as Debt;
            const transactionCurrency = sourceAccount.currency;

            if (debt.type === 'Tarjeta de Crédito' && debt.accountId) {
                const creditCardAccount = accounts.find(acc => acc.id === debt.accountId);
                if (!creditCardAccount || creditCardAccount.currency !== transactionCurrency) {
                     console.error("Cross-currency payments to credit cards are not supported.");
                     return;
                }
                const paymentOutTx = { id: uuidv4(), type: 'Gasto', description: `Pago a TC: ${debt.name}`, amount, accountId, category: 'Pago de Deudas', date: date || serverTimestamp(), currency: transactionCurrency };
                const paymentInTx = { id: uuidv4(), type: 'Ingreso', description: `Recepción de pago desde ${sourceAccount.name}`, amount, accountId: debt.accountId, category: 'Pago de Deudas', date: date || serverTimestamp(), currency: transactionCurrency };
                batch.set(doc(collection(userDocRef, 'transactions'), paymentOutTx.id), paymentOutTx);
                batch.set(doc(collection(userDocRef, 'transactions'), paymentInTx.id), paymentInTx);
            } else {
                const newTransaction = { id: uuidv4(), type: 'Gasto', description: `Pago de ${debt.name}`, amount, accountId, category: 'Pago de Deudas', date: date || serverTimestamp(), currency: transactionCurrency };
                batch.set(doc(collection(userDocRef, 'transactions'), newTransaction.id), newTransaction);
            }
            const debtRef = doc(userDocRef, 'debts', debt.id);
            const currentDebt = debts.find(d => d.id === debt.id);
            if (currentDebt) {
              batch.update(debtRef, { totalAmount: currentDebt.totalAmount - amount });
            }
        } else if (type === 'obligation') {
            const obligation = target as FixedTransaction;
            const newTransaction = { id: uuidv4(), type: obligation.type, description: obligation.description, amount: obligation.amount, accountId: accountId, category: obligation.budgetId, fixedTransactionId: obligation.id, date: date || serverTimestamp(), currency: sourceAccount.currency };
            batch.set(doc(collection(userDocRef, 'transactions'), newTransaction.id), newTransaction);
        }

        try {
            await batch.commit();
        } catch (error) {
            console.error("Error handling payment:", error);
        }
    },
}));


function convertTimestampsToDates(obj: any): any {
    if (obj instanceof Timestamp) {
        return obj.toDate();
    }
    if (Array.isArray(obj)) {
        return obj.map(convertTimestampsToDates);
    }
    if (obj !== null && typeof obj === 'object') {
        const newObj: { [key: string]: any } = {};
        for (const key in obj) {
            newObj[key] = convertTimestampsToDates(obj[key]);
        }
        return newObj;
    }
    return obj;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const state = useData();
  const { setLoadingData } = useData.getState();

  useEffect(() => {
    if (authLoading) {
        setLoadingData(true);
        return;
    }
    if (!user) {
      useData.setState(initialUserData);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribes: (() => void)[] = [];
    
    const unsubRoot = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
            const rootData = docSnap.data();
            useData.setState({
                monthlyIncome: rootData.monthlyIncome ?? initialUserData.monthlyIncome,
                multiCurrencyEnabled: rootData.multiCurrencyEnabled ?? initialUserData.multiCurrencyEnabled,
                exchangeRate: rootData.exchangeRate ?? initialUserData.exchangeRate,
                tourCompleted: rootData.tourCompleted ?? initialUserData.tourCompleted,
            });
        } else {
            setDoc(userDocRef, {
                monthlyIncome: initialUserData.monthlyIncome,
                multiCurrencyEnabled: initialUserData.multiCurrencyEnabled,
                exchangeRate: initialUserData.exchangeRate,
                tourCompleted: initialUserData.tourCompleted,
            }).catch(e => console.error("Error creating user document", e));
        }
    }, (error) => console.error("Root snapshot error:", error));
    unsubscribes.push(unsubRoot);

    const createCollectionListener = <T>(collectionName: string, setter: (data: T[]) => void) => {
        const collRef = collection(userDocRef, collectionName);
        const q = query(collRef);
        const unsub = onSnapshot(q, (querySnapshot) => {
            const items = querySnapshot.docs.map(d => convertTimestampsToDates(d.data() as DocumentData)) as T[];
            setter(items);
        }, (error) => console.error(`Snapshot error for ${collectionName}:`, error));
        return unsub;
    };
    
    unsubscribes.push(createCollectionListener('accounts', state.setAccounts));
    unsubscribes.push(createCollectionListener('budgets', state.setBudgets));
    unsubscribes.push(createCollectionListener('transactions', state.setTransactions));
    unsubscribes.push(createCollectionListener('savingsGoals', state.setSavingsGoals));
    unsubscribes.push(createCollectionListener('fixedTransactions', state.setFixedTransactions));
    unsubscribes.push(createCollectionListener('debts', state.setDebts));
    
    setLoadingData(false);

    return () => unsubscribes.forEach(unsub => unsub());
  }, [user, authLoading, setLoadingData, state.setAccounts, state.setBudgets, state.setTransactions, state.setSavingsGoals, state.setFixedTransactions, state.setDebts]);
  
  return (
    <DataContext.Provider value={state}>
      {children}
    </DataContext.Provider>
  );
};
