import type { MuscleGroup } from "../MuscleGroup/MuscleGroup";

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup | null;
}
