import { CreatePerformedExerciseDto } from "@/domain/PerformedExercise/CreatePerformedExerciseDto";
import { PerformedSet } from "@/domain/PerformedSet/PerformedSet";
import { useApi } from "@/hooks/ApiProvider";
import { useGlobalContext } from "@/hooks/GlobalProvider";
import { useMutation, type UseMutateAsyncFunction, type UseMutateFunction } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { randomUUID } from "expo-crypto";
import { useCallback } from "react";
import { Alert } from "react-native";
import { useAuth0 } from "react-native-auth0";
import type { Exercise } from "../domain/Exercise/Exercise";
import type { MuscleGroup } from "../domain/MuscleGroup/MuscleGroup";
import type { PerformedExercise } from "../domain/PerformedExercise/PerformedExercise";
import type { Session } from "../domain/Session/Session";
import { useCreateExercise } from "./exerciseService";
import { useCreateMuscleGroup } from "./muscleGroupService";

export const useDeletePE = (id: string, sessionLocalDate: string, exerciseName: string) => {
  // Consume api, auth, and queryClient contexts
  const { user } = useAuth0();
  const api = useApi();
  const sessionKey = ["sessions", user?.sub, sessionLocalDate];

  // Define mutation function
  const deletePE = () => api.delete<void>("performed-exercises/" + id).then(() => {});

  // Return useMutation hook
  return useMutation<void, AxiosError, void, { previousPE: PerformedExercise | undefined }>({
    mutationFn: deletePE,
    onError: () => Alert.alert("Failed to delete exercise " + exerciseName),
    onMutate: async (_variables, context) => {
      await context.client.cancelQueries({ queryKey: sessionKey });
      const previousPE = context.client.getQueryData<Session | null>(sessionKey)?.performedExercises.find((exercise) => exercise.id === id);

      context.client.setQueryData<Session | null>(
        sessionKey,
        (existingSession) =>
          existingSession && {
            ...existingSession,
            performedExercises: existingSession.performedExercises.filter((exercise) => exercise.id !== id),
          },
      );
      return { previousPE };
    },
    onSettled: (data, error, variables, onMutateResult, context) => {
      return context.client.invalidateQueries({ queryKey: sessionKey });
    },
  });
};

export type AddToLogModel =
  | { exerciseId: string; exerciseName?: never; muscleGroupId?: never; muscleGroupName?: never }
  | { exerciseName: string; exerciseId?: never; muscleGroupId: string; muscleGroupName?: never }
  | { exerciseName: string; exerciseId?: never; muscleGroupName: string; muscleGroupId?: never };

class AddToLogError extends Error {}

type AddToLogVariables = AddToLogModel & {
  performedExerciseId: string;
  firstSetId: string;
};

function createAddToLogVariables(model: AddToLogModel): AddToLogVariables {
  return { ...model, performedExerciseId: randomUUID(), firstSetId: randomUUID() };
}

export const useAddToLog = (sessionLocalDate: string) => {
  const { newSetId } = useGlobalContext();
  const { mutateAsync: createExercise } = useCreateExercise();
  const { mutateAsync: createMuscleGroup } = useCreateMuscleGroup();
  const { user } = useAuth0();
  const api = useApi();
  const sessionKey = ["sessions", user?.sub, sessionLocalDate];

  const addEntry = async (exerciseId: string, performedExerciseId: string) => {
    let session: Session | null = null;
    try {
      session = await api.get<Session>("sessions/" + sessionLocalDate).then((response) => response.data);
    } catch (error) {
      if (error instanceof AxiosError && error.response && error.response.status === 404) {
        session = await api.post<Session>("sessions/" + sessionLocalDate, { name: sessionLocalDate }).then((response) => response.data);
      } else {
        throw error;
      }
    }
    if (session == null) {
      throw new Error("session failed to create");
    }

    // create a PE on the session
    const body: CreatePerformedExerciseDto = {
      exerciseId,
      sessionId: session.id,
      position: getNextPosition(session.performedExercises),
    };
    return api
      .put<PerformedExercise>("performed-exercises/" + performedExerciseId, body)
      .then((response) => response.data);
  };

  const addToLog = async (variables: AddToLogVariables) => {
    const { exerciseId, exerciseName, muscleGroupName, performedExerciseId, firstSetId } = variables;
    let muscleGroupId = variables.muscleGroupId;
    let failureMessage = "Failed to create muscle group";
    try {
      if (muscleGroupName !== undefined) {
        muscleGroupId = (await createMuscleGroup({ name: muscleGroupName })).id;
      }
      failureMessage = muscleGroupName === undefined
        ? "Failed to create exercise"
        : `Created muscle group '${muscleGroupName}' but failed to create exercise`;
      const id = exerciseId ?? (await createExercise({ name: exerciseName, muscleGroupId })).id;
      failureMessage = "Created exercise but failed to add it to log";
      const performedExercise = await addEntry(id, performedExerciseId);
      failureMessage = "Created exercise and added it to log but failed to create first set";
      const { data: firstSet } = await api.put<PerformedSet>(`sets/${firstSetId}`, {
        performedExerciseId: performedExercise.id,
        position: 0,
        weight: 0,
        reps: 1,
      });
      return { ...performedExercise, sets: [firstSet] };
    } catch (cause) {
      if (exerciseId !== undefined) throw cause;
      if (muscleGroupId === undefined && cause instanceof AxiosError) {
        if (cause.response?.status === 422) failureMessage = "You can have up to 50 muscle groups. Choose an existing group instead.";
        if (cause.response?.status === 409) failureMessage = "A muscle group with that name already exists. Choose it from the list.";
      }
      throw new AddToLogError(failureMessage, { cause });
    }
  };
  const mutation = useMutation<PerformedExercise, Error, AddToLogVariables>({
    mutationFn: addToLog,
    onError: (error) => {
      Alert.alert(error instanceof AddToLogError ? error.message : "Failed to add performed exercise to log");
      console.log(error.cause ?? error);
    },
    onMutate: async (variables, context) => {
      await context.client.cancelQueries({ queryKey: sessionKey });

      let exercise: Exercise;
      if (variables.exerciseName !== undefined) {
        const muscleGroup = variables.muscleGroupName !== undefined
          ? { id: randomUUID(), name: variables.muscleGroupName }
          : context.client.getQueryData<MuscleGroup[]>(["muscle-groups", user?.sub])?.find((group) => group.id === variables.muscleGroupId);
        if (!muscleGroup) throw new AddToLogError("Muscle group no longer available. Choose another group.");
        exercise = { id: randomUUID(), name: variables.exerciseName, muscleGroup };
      } else {
        const cached = context.client.getQueryData<Exercise[]>(["exercises", user?.sub])?.find((item) => item.id === variables.exerciseId);
        if (!cached) throw new Error("The exerciseId didn't exist in the cache when trying to add a PE to the log");
        exercise = cached;
      }

      newSetId.current = variables.firstSetId;
      context.client.setQueryData<Session | null>(sessionKey, (existingSession) => {
        const session: Session = existingSession ?? {
          id: variables.performedExerciseId,
          date: sessionLocalDate,
          name: sessionLocalDate,
          performedExercises: [],
        };

        return {
          ...session,
          performedExercises: [
            ...session.performedExercises,
            {
              id: variables.performedExerciseId,
              position: getNextPosition(session.performedExercises),
              exercise,
              sets: [
                {
                  id: variables.firstSetId,
                  position: 0,
                  weight: 0,
                  reps: 1,
                },
              ],
            },
          ],
        };
      });
    },
    onSettled: (data, error, variables, onMutateResult, context) => {
      return context.client.invalidateQueries({ queryKey: sessionKey });
    },
  });

  const mutate = useCallback<UseMutateFunction<PerformedExercise, Error, AddToLogModel>>(
    (model, options) => mutation.mutate(createAddToLogVariables(model), options),
    [mutation.mutate],
  );
  const mutateAsync = useCallback<UseMutateAsyncFunction<PerformedExercise, Error, AddToLogModel>>(
    (model, options) => mutation.mutateAsync(createAddToLogVariables(model), options),
    [mutation.mutateAsync],
  );

  return { ...mutation, mutate, mutateAsync };
};

function getNextPosition(performedExercises: PerformedExercise[]) {
  if (performedExercises === null) return 0;

  let position = 0;
  const n = performedExercises.length;
  if (n > 0) {
    position = performedExercises[n - 1].position + 1;
  }
  return position;
}
