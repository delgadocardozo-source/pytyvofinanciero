
'use client';
import { useState, useEffect, useCallback } from 'react';

// This hook is deprecated and will be removed.
// Use the DataProvider context instead for Firestore-backed state.

function usePersistentState<T>(key: string, initialValue: T): [T, (value: T | ((prevState: T) => T)) => void, boolean] {
  const [state, setState] = useState<T>(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
    // This hook no longer interacts with localStorage.
    // It's just a placeholder to avoid breaking the app during refactoring.
    setState(initialValue);
  }, [key]);

  const setMemoryState = useCallback((newValue: T | ((prevState: T) => T)) => {
    setState(newValue);
  }, []);

  return [state, setMemoryState, isLoaded];
}

export default usePersistentState;
