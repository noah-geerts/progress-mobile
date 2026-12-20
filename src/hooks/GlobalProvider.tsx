import dayjs, { type Dayjs } from "dayjs";
import { createContext, useContext, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";

type GlobalContextValue = {
  currentDay: Dayjs;
  setCurrentDay: Dispatch<SetStateAction<Dayjs>>;
  automaticSetId: RefObject<string | null>;
};

const GlobalContext = createContext<GlobalContextValue | null>(null);

export function useGlobalContext(): GlobalContextValue {
  const context = useContext(GlobalContext);
  if (context === null) {
    throw new Error("useGlobalContext called outside of GlobalProvider");
  }
  return context;
}

export default function GlobalProvider({ children }: { children: ReactNode }) {
  const [currentDay, setCurrentDay] = useState<Dayjs>(() => dayjs().startOf("day"));
  const automaticSetId = useRef<string | null>(null);

  return <GlobalContext value={{ currentDay, setCurrentDay, automaticSetId }}>{children}</GlobalContext>;
}
