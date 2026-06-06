import { useState, useCallback } from 'react';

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
}

export function getSheetProgress(sheetId: string) {
  const progress = getProgress();
  const sheetData = progress[sheetId] || {};
  const solved = Object.values(sheetData).filter(Boolean).length;
  return { solved, solvedMap: sheetData };
}

export function useSheetProgress(sheetId: string) {
  const [progress, setProgress] = useState(() => getSheetProgress(sheetId));
  
  const toggle = useCallback((problemId: string | number) => {
    toggleProblem(sheetId, problemId);
    setProgress(getSheetProgress(sheetId));
  }, [sheetId]);

  return { ...progress, toggle };
}
