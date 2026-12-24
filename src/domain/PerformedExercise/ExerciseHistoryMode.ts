export type PerformedExerciseInstance = {
  sessionDate: string;
  performedExerciseId: string;
};

export type ExerciseHistoryMode =
  | {
      state: "ON";
      instances: PerformedExerciseInstance[];
      current: number;
    }
  | {
      state: "OFF";
    }
  | {
      state: "PENDING";
    };
