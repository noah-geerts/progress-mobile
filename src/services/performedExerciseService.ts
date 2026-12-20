import { CreatePerformedExerciseDto } from "@/domain/PerformedExercise/CreatePerformedExerciseDto";
import { useApi } from "@/hooks/ApiProvider";
import { UseMutateAsyncFunction, UseMutateFunction, useMutation } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { randomUUID } from "expo-crypto";
import { useCallback } from "react";
import { Alert } from "react-native";
import { useAuth0 } from "react-native-auth0";
import type { Exercise } from "../domain/Exercise/Exercise";
import type { PerformedExercise } from "../domain/PerformedExercise/PerformedExercise";
import type { Session } from "../domain/Session/Session";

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

type AddToLogVariables = {
  id: string;
  exerciseId: string;
};

export type AddToLogModel = {
  exerciseId: string;
};

export const useAddToLog = (sessionLocalDate: string) => {
  // Consume api, auth, and queryClient contexts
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
    return await api.put<PerformedExercise>("performed-exercises/" + variables.id, body).then((response) => response.data);
  };
  const mutation = useMutation<PerformedExercise, AxiosError, AddToLogVariables>({
    mutationFn: addToLog,
    onError: () => Alert.alert("Failed to add performed exercise to log"),
    onMutate: async (variables, context) => {
      await context.client.cancelQueries({ queryKey: sessionKey });

      const exercise = context.client
        .getQueryData<Exercise[]>(["exercises", user?.sub])
        ?.find((exercise) => exercise.id === variables.exerciseId);
      if (!exercise) {
        throw new Error("The exerciseId didn't exist in the cache when trying to add a PE to the log");
      }

      context.client.setQueryData<Session | null>(sessionKey, (existingSession) => {
        const session: Session = existingSession ?? {
          id: variables.id,
          date: sessionLocalDate,
          name: sessionLocalDate,
          performedExercises: [],
        };

        return {
          ...session,
          performedExercises: [
            ...session.performedExercises,
            { id: variables.id, position: getNextPosition(session.performedExercises), exercise, sets: [] },
          ],
        };
      });
    },
    onSettled: (data, error, variables, onMutateResult, context) => {
      return context.client.invalidateQueries({ queryKey: sessionKey });
    },
  });

  // Generate once per invocation, before onMutate and mutationFn run.
  const mutate = useCallback<UseMutateFunction<PerformedExercise, AxiosError, AddToLogModel>>(
    (body, options) => mutation.mutate({ ...body, id: randomUUID() }, options),
    [mutation.mutate],
  );
  const mutateAsync = useCallback<UseMutateAsyncFunction<PerformedExercise, AxiosError, AddToLogModel>>(
    (body, options) => mutation.mutateAsync({ ...body, id: randomUUID() }, options),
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
