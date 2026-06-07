import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'academy_progress';

export interface SheetProgress {
  [sheetId: string]: {
    [problemId: string]: boolean;
  }
}

export function getProgress(): SheetProgress {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function toggleProblem(sheetId: string, problemId: string | number): void {
  const progress = getProgress();
  if (!progress[sheetId]) progress[sheetId] = {};
  progress[sheetId][String(problemId)] = !progress[sheetId][String(problemId)];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  window.dispatchEvent(new Event('academy_progress_updated'));
}

export function getSheetProgress(sheetId: string) {
  const progress = getProgress();
  const sheetData = progress[sheetId] || {};
  const solved = Object.values(sheetData).filter(Boolean).length;
  return { solved, solvedMap: sheetData };
}

export function useSheetProgress(sheetId: string) {
  const [progress, setProgress] = useState(() => getSheetProgress(sheetId));
  
  useEffect(() => {
    const handleUpdate = () => setProgress(getSheetProgress(sheetId));
    window.addEventListener('academy_progress_updated', handleUpdate);
    
    // Also re-check on mount to ensure we have the latest
    handleUpdate();
    
    return () => window.removeEventListener('academy_progress_updated', handleUpdate);
  }, [sheetId]);

  const toggle = useCallback((problemId: string | number) => {
    toggleProblem(sheetId, problemId);
  }, [sheetId]);

  return { ...progress, toggle };
}
