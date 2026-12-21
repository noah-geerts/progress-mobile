export type PerformedExerciseDate = {
  sessionDate: string;
  performedExerciseId: string;
};

export type ExerciseHistoryMode =
  | {
      state: "ON";
      dates: PerformedExerciseDate[];
      current: number;
      original: PerformedExerciseDate;
    }
  | {
      state: "OFF";
    }
  | {
      state: "PENDING";
    };
