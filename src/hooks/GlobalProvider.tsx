import type { ExerciseHistoryMode, PerformedExerciseDate } from "@/domain/PerformedExercise/PerformedExerciseDate";
import { getPerformedExerciseDates } from "@/services/performedExerciseService";
import dayjs, { type Dayjs } from "dayjs";
import { createContext, useContext, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import { Alert } from "react-native";

type GlobalContextValue = {
  currentDay: Dayjs;
  setCurrentDay: Dispatch<SetStateAction<Dayjs>>;
  newSetId: RefObject<string | null>;

  exerciseHistoryMode: ExerciseHistoryMode;
  enterHistoryMode: (performedExerciseId: string) => Promise<void>;
  exitHistoryMode: () => void;
  goToOlderPerformedExercise: () => void;
  goToNewerPerformedExercise: () => void;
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
  const newSetId = useRef<string | null>(null); // used temporarily after creating a set to autofocus it on first render

  const [exerciseHistoryMode, setExerciseHistoryMode] = useState<ExerciseHistoryMode>({ state: "OFF" });

  function goToDate(date: PerformedExerciseDate) {
    setCurrentDay(dayjs(date.sessionDate));
  }

  async function enterHistoryMode(performedExerciseId: string) {
    if (exerciseHistoryMode.state !== "OFF") return;
    setExerciseHistoryMode({ state: "PENDING" });
    const original = { sessionDate: currentDay.format("YYYY-MM-DD"), performedExerciseId };
    try {
      const dates = await getPerformedExerciseDates(performedExerciseId);
      if (!dates.length) {
        Alert.alert("No previous instances", "No previous instances of this exercise.");
        return;
      }
      setExerciseHistoryMode({ state: "ON", dates, current: 0, original });
      goToDate(dates[0]);
    } catch (error) {
      Alert.alert("Could not open exercise", error instanceof Error ? error.message : "Could not load exercise history.");
    }
  }

  function exitHistoryMode() {
    if (exerciseHistoryMode.state !== "ON") return;
    goToDate(exerciseHistoryMode.original);
    setExerciseHistoryMode({ state: "OFF" });
  }

  function goToOlderPerformedExercise() {
    if (exerciseHistoryMode.state !== "ON") return;
    const current = exerciseHistoryMode.current + 1;
    if (current >= exerciseHistoryMode.dates.length) return;
    setExerciseHistoryMode({ ...exerciseHistoryMode, current });
    goToDate(exerciseHistoryMode.dates[current]);
  }

  function goToNewerPerformedExercise() {
    if (exerciseHistoryMode.state !== "ON") return;
    if (exerciseHistoryMode.current === 0) {
      exitHistoryMode();
      return;
    }
    const current = exerciseHistoryMode.current - 1;
    setExerciseHistoryMode({ ...exerciseHistoryMode, current });
    goToDate(exerciseHistoryMode.dates[current]);
  }

  return (
    <GlobalContext
      value={{
        currentDay,
        setCurrentDay,
        newSetId,
        exerciseHistoryMode,
        enterHistoryMode,
        goToOlderPerformedExercise,
        goToNewerPerformedExercise,
        exitHistoryMode,
      }}
    >
      {children}
    </GlobalContext>
  );
}
