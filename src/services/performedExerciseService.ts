import { CreatePerformedExerciseDto } from "@/domain/PerformedExercise/CreatePerformedExerciseDto";
import type { PerformedExerciseInstance } from "@/domain/PerformedExercise/ExerciseHistoryMode";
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
import type { PerformedExercise } from "../domain/PerformedExercise/PerformedExercise";
import type { Session } from "../domain/Session/Session";

// Replace with real log IDs for UI testing, newest date and highest position first.
const mockInstances: PerformedExerciseInstance[] = [
  { sessionDate: "2026-12-21", performedExerciseId: "188c6440-66cc-4e16-8ea1-300f59e6212c" },
  { sessionDate: "2026-12-20", performedExerciseId: "b56e2d1b-e127-40c7-8f0c-8a86806fe77e" },
  { sessionDate: "2026-12-20", performedExerciseId: "33aa926b-f431-4d5a-ae5a-50ebea8d06e9" },
  { sessionDate: "2026-12-20", performedExerciseId: "4e257c99-6907-4f2b-8db1-e801d973d576" },
  { sessionDate: "2026-12-19", performedExerciseId: "51653554-74aa-45b6-98b3-beb070291e7c" },
];

// TODO: Request the previous ten instances relative to this PE when the endpoint is available.
export async function getInstances(performedExerciseId: string): Promise<PerformedExerciseInstance[]> {
  return mockInstances;
}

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

export type AddToLogModel = {
  exerciseId: string;
};

type AddToLogVariables = AddToLogModel & {
  performedExerciseId: string;
  firstSetId: string;
};

function createAddToLogVariables(model: AddToLogModel): AddToLogVariables {
  return { ...model, performedExerciseId: randomUUID(), firstSetId: randomUUID() };
}

export const useAddToLog = (sessionLocalDate: string) => {
  const { newSetId } = useGlobalContext();
  const { user } = useAuth0();
  const api = useApi();
  const sessionKey = ["sessions", user?.sub, sessionLocalDate];

  // Define mutation function
  // promise that checks if the session exists, creates it if not, and then creates the performed exercise
  const addToLog = async (variables: AddToLogVariables) => {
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
      exerciseId: variables.exerciseId,
      sessionId: session.id,
      position: getNextPosition(session.performedExercises),
    };
    const performedExercise: PerformedExercise = await api
      .put<PerformedExercise>("performed-exercises/" + variables.performedExerciseId, body)
      .then((response) => response.data);
    const { data: firstSet } = await api.put<PerformedSet>(`sets/${variables.firstSetId}`, {
      performedExerciseId: performedExercise.id,
      position: 0,
      weight: 0,
      reps: 1,
    });
    return { ...performedExercise, sets: [firstSet] };
  };
  const mutation = useMutation<PerformedExercise, AxiosError, AddToLogVariables>({
    mutationFn: addToLog,
    onError: (error) => {
      Alert.alert("Failed to add performed exercise to log");
      console.log(error);
    },
    onMutate: async (variables, context) => {
      await context.client.cancelQueries({ queryKey: sessionKey });

      const exercise = context.client
        .getQueryData<Exercise[]>(["exercises", user?.sub])
        ?.find((exercise) => exercise.id === variables.exerciseId);
      if (!exercise) {
        throw new Error("The exerciseId didn't exist in the cache when trying to add a PE to the log");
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

  const mutate = useCallback<UseMutateFunction<PerformedExercise, AxiosError, AddToLogModel>>(
    (model, options) => mutation.mutate(createAddToLogVariables(model), options),
    [mutation.mutate],
  );
  const mutateAsync = useCallback<UseMutateAsyncFunction<PerformedExercise, AxiosError, AddToLogModel>>(
    (model, options) => mutation.mutateAsync(createAddToLogVariables(model), options),
    [mutation.mutateAsync],
  );

  return { ...mutation, mutate, mutateAsync };
};

function getNextPosition(performedExercises: PerformedExercise[]) {
  let position = 0;
  const n = performedExercises.length;
  if (n > 0) {
    position = performedExercises[n - 1].position + 1;
  }
  return position;
}
