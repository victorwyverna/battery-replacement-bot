import { createContext, useContext, useState, type ReactNode } from 'react';

type Pair = { battery: string; bike: string };
function useSessionState() {
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [battery, setBattery] = useState('');
  const [bike, setBike] = useState('');
  const [counts, setCounts] = useState(['', '', '', '']);
  const [recordedBikes, setRecordedBikes] = useState<string[]>([]);
  const [bikeDraft, setBikeDraft] = useState('');
  return {
    pairs,
    setPairs,
    battery,
    setBattery,
    bike,
    setBike,
    counts,
    setCounts,
    recordedBikes,
    setRecordedBikes,
    bikeDraft,
    setBikeDraft,
  };
}
const SessionContext = createContext<ReturnType<typeof useSessionState> | null>(
  null,
);
export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useSessionState();
  return (
    <SessionContext.Provider value={session}>
      {children}
    </SessionContext.Provider>
  );
}
export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionProvider is required');
  return session;
}
