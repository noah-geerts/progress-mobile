import type { ExerciseHistoryMode, PerformedExerciseInstance } from "@/domain/PerformedExercise/ExerciseHistoryMode";
import dayjs, { type Dayjs } from "dayjs";
import { createContext, useContext, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import { Alert } from "react-native";
import { useApi } from "./ApiProvider";

type GlobalContextValue = {
  currentDay: Dayjs;
  setCurrentDay: Dispatch<SetStateAction<Dayjs>>;
  newSetId: RefObject<string | null>;

  exerciseHistoryMode: ExerciseHistoryMode;
  enterHistoryMode: (performedExerciseId: string, onSuccess: () => void) => Promise<void>;
  exitHistoryMode: () => void;
  goToOlderPerformedExercise: () => void;
  goToNewerPerformedExercise: () => void;
  gotToOriginalPerformedExercise: () => void;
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

  const api = useApi();

  function goToInstance(date: PerformedExerciseInstance) {
    if (date.sessionDate !== currentDay.format("YYYY-MM-DD")) {
      setCurrentDay(dayjs(date.sessionDate));
    }
  }

  async function enterHistoryMode(performedExerciseId: string, onSuccess: () => void) {
    if (exerciseHistoryMode.state !== "OFF") return;
    setExerciseHistoryMode({ state: "PENDING" });
    try {
      const instances = await api
        .get<PerformedExerciseInstance[]>(`performed-exercises/recent-instances/${performedExerciseId}`)
        .then((response) => response.data);
      if (instances.length <= 1) {
        Alert.alert("There are no previous instances of this exercise.");
        setExerciseHistoryMode({ state: "OFF" });
        return;
      }
      onSuccess();
      setExerciseHistoryMode({ state: "ON", instances, current: 1 });
      goToInstance(instances[1]);
    } catch (error) {
      Alert.alert(
        "Could not find previous instances of this exercise",
        error instanceof Error ? error.message : "Could not load exercise history.",
      );
      setExerciseHistoryMode({ state: "OFF" });
    }
  }

  function exitHistoryMode() {
    if (exerciseHistoryMode.state !== "ON") return;

    setExerciseHistoryMode({ state: "OFF" });
    goToInstance(exerciseHistoryMode.instances[0]);
  }

  function gotToOriginalPerformedExercise() {
    if (exerciseHistoryMode.state !== "ON") return;
    setExerciseHistoryMode({ ...exerciseHistoryMode, current: 0 });
    goToInstance(exerciseHistoryMode.instances[0]);
  }

  function goToOlderPerformedExercise() {
    if (exerciseHistoryMode.state !== "ON") return;
    const current = exerciseHistoryMode.current + 1;
    if (current >= exerciseHistoryMode.instances.length) return;

    setExerciseHistoryMode({ ...exerciseHistoryMode, current });
    goToInstance(exerciseHistoryMode.instances[current]);
  }

  function goToNewerPerformedExercise() {
    if (exerciseHistoryMode.state !== "ON") return;
    const current = exerciseHistoryMode.current - 1;
    if (current < 0) return;

    setExerciseHistoryMode({ ...exerciseHistoryMode, current });
    goToInstance(exerciseHistoryMode.instances[current]);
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
        gotToOriginalPerformedExercise,
        exitHistoryMode,
      }}
    >
      {children}
    </GlobalContext>
  );
}
