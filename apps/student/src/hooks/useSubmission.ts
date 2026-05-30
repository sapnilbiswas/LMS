import { useEffect, useRef, type RefObject } from 'react';
import { api } from '../api/axios';

const TERMINAL_VERDICTS = new Set(['AC', 'WA', 'TLE', 'MLE', 'RE', 'CE', 'SE']);

export function getVerdictLabel(verdict: string) {
  switch (verdict) {
    case 'AC': return 'Accepted';
    case 'WA': return 'Wrong Answer';
    case 'TLE': return 'Time Limit Exceeded';
    case 'MLE': return 'Memory Limit Exceeded';
    case 'CE': return 'Compilation Error';
    case 'RE': return 'Runtime Error';
    case 'SE': return 'System Error';
    case 'JUDGING': return 'Judging...';
    default: return 'Pending...';
  }
}

export function isTerminalVerdict(verdict?: string | null) {
  return !!verdict && TERMINAL_VERDICTS.has(verdict);
}

export async function pollSubmissionUntilDone(
  submissionId: string,
  options?: {
    intervalMs?: number;
    maxAttempts?: number;
    onUpdate?: (submission: any) => void;
  }
): Promise<any> {
  const intervalMs = options?.intervalMs ?? 1500;
  const maxAttempts = options?.maxAttempts ?? 40;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { data } = await api.get(`/submissions/${submissionId}`);
    options?.onUpdate?.(data);

    if (isTerminalVerdict(data.verdict)) {
      return data;
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error('Submission evaluation timed out');
}

export function useSubmissionSocket(userId?: string) {
  const socketRef = useRef<any>(null);

  useEffect(() => {
    if (!userId) return;

    let mounted = true;

    import('socket.io-client').then(({ io }) => {
      if (!mounted) return;

      const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:4000', {
        withCredentials: true,
        transports: ['websocket', 'polling']
      });

      socket.on('connect', () => {
        socket.emit('subscribe', userId);
      });

      socketRef.current = socket;
    });

    return () => {
      mounted = false;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [userId]);

  return socketRef;
}

export function waitForSubmissionUpdate(
  submissionId: string,
  socketRef: RefObject<any>,
  timeoutMs = 60000
): Promise<any> {
  return new Promise((resolve, reject) => {
    const socket = socketRef.current;
    if (!socket) {
      reject(new Error('Socket not connected'));
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Submission evaluation timed out'));
    }, timeoutMs);

    const handler = (payload: any) => {
      if (payload.submissionId !== submissionId) return;
      if (!isTerminalVerdict(payload.verdict)) return;
      cleanup();
      resolve(payload);
    };

    const cleanup = () => {
      clearTimeout(timer);
      socket.off('submission_update', handler);
    };

    socket.on('submission_update', handler);
  });
}
