import dayjs, { type Dayjs } from "dayjs";
import { createContext, useContext, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";

type CurrentDayContextValue = {
  currentDay: Dayjs;
  setCurrentDay: Dispatch<SetStateAction<Dayjs>>;
  automaticSetId: RefObject<string | null>;
};

const CurrentDayContext = createContext<CurrentDayContextValue | null>(null);

export function useCurrentDay(): CurrentDayContextValue {
  const context = useContext(CurrentDayContext);
  if (context === null) {
    throw new Error("useCurrentDay called outside of CurrentDayProvider");
  }
  return context;
}

export default function CurrentDayProvider({ children }: { children: ReactNode }) {
  const [currentDay, setCurrentDay] = useState<Dayjs>(() => dayjs().startOf("day"));
  const automaticSetId = useRef<string | null>(null);

  return <CurrentDayContext value={{ currentDay, setCurrentDay, automaticSetId }}>{children}</CurrentDayContext>;
}
