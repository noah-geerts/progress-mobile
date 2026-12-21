import type { Session } from "@/domain/Session/Session";
import { useApi } from "@/hooks/ApiProvider";
import { useGlobalContext } from "@/hooks/GlobalProvider";
import { useMutation, type UseMutateAsyncFunction, type UseMutateFunction } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { randomUUID } from "expo-crypto";
import { useCallback } from "react";
import { Alert } from "react-native";
import { useAuth0 } from "react-native-auth0";
import type { CreateSetDto } from "../domain/PerformedSet/CreatePerformedSetDto";
import type { PerformedSet } from "../domain/PerformedSet/PerformedSet";
import type { UpdateSetDto } from "../domain/PerformedSet/UpdatePerformedSetDto";

type CreateSetVariables = CreateSetDto & { id: string };

/** Accepts a body via mutate/mutateAsync and generates a shared ID for the optimistic set and PUT request. */
export const useCreateSet = (sessionLocalDate: string, exerciseName: string) => {
  // Use auth, api, and tanstack query contexts
  const { user } = useAuth0();
  const api = useApi();
  const sessionKey = ["sessions", user?.sub, sessionLocalDate];
  const { newSetId } = useGlobalContext();

  // Define query function using axios instance
  const createSet = ({ id, ...body }: CreateSetVariables) => api.put<PerformedSet>(`sets/${id}`, body).then((response) => response.data);

  const mutation = useMutation<PerformedSet, AxiosError, CreateSetVariables>({
    mutationFn: createSet,
    onError: () => Alert.alert("Failed to create set on " + exerciseName),
    onMutate: async (newSet, context) => {
      await context.client.cancelQueries({ queryKey: sessionKey });
      const optimisticSet: PerformedSet = {
        id: newSet.id,
        position: newSet.position,
        reps: newSet.reps,
        weight: newSet.weight,
      };

      newSetId.current = newSet.id;
      context.client.setQueryData<Session | null>(
        sessionKey,
        (existingSession) =>
          existingSession && {
            ...existingSession,
            performedExercises: existingSession.performedExercises.map((performedExercise) =>
              performedExercise.id === newSet.performedExerciseId
                ? {
                    ...performedExercise,
                    sets: [...performedExercise.sets, optimisticSet],
                  }
                : performedExercise,
            ),
          },
      );
    },
    onSettled: (data, error, variables, onMutateResult, context) => {
      return context.client.invalidateQueries({ queryKey: sessionKey });
    },
  });

  // Generate once per invocation, before onMutate and mutationFn run.
  const mutate = useCallback<UseMutateFunction<PerformedSet, AxiosError, CreateSetDto>>(
    (body, options) => mutation.mutate({ ...body, id: randomUUID() }, options),
    [mutation.mutate],
  );
  const mutateAsync = useCallback<UseMutateAsyncFunction<PerformedSet, AxiosError, CreateSetDto>>(
    (body, options) => mutation.mutateAsync({ ...body, id: randomUUID() }, options),
    [mutation.mutateAsync],
  );

  return { ...mutation, mutate, mutateAsync };
};

export const useUpdateSet = (id: string, sessionLocalDate: string) => {
  // Use auth, api, and tanstack query contexts
  const { user } = useAuth0();
  const api = useApi();
  const sessionKey = ["sessions", user?.sub, sessionLocalDate];

  // Define query function using axios instance
  const updateSet = (body: UpdateSetDto) => api.patch<PerformedSet>("sets/" + id, body).then((response) => response.data);

  // Return tanstack query hook
  return useMutation<PerformedSet, AxiosError, UpdateSetDto, { previousSet: PerformedSet | undefined }>({
    mutationFn: updateSet,
    onError: () => Alert.alert("Failed to update set"),
    onMutate: async (updateSetDto, context) => {
      await context.client.cancelQueries({ queryKey: sessionKey });
      const previousSet = context.client
        .getQueryData<Session | null>(sessionKey)
        ?.performedExercises.flatMap((performedExercise) => performedExercise.sets)
        .find((set) => set.id === id);
      context.client.setQueryData<Session | null>(
        sessionKey,
        (existingSession) =>
          existingSession && {
            ...existingSession,
            performedExercises: existingSession.performedExercises.map((performedExercise) => ({
              ...performedExercise,
              sets: performedExercise.sets.map((set) =>
                set.id === id
                  ? {
                      ...set,
                      reps: updateSetDto.reps,
                      weight: updateSetDto.weight,
                    }
                  : set,
              ),
            })),
          },
      );
      return { previousSet };
    },
    onSettled: (data, error, variables, onMutateResult, context) => {
      return context.client.invalidateQueries({ queryKey: sessionKey });
    },
  });
};

export const useDeleteSet = (id: string, sessionLocalDate: string) => {
  // Use auth, api, and tanstack query contexts
  const { user } = useAuth0();
  const api = useApi();
  const sessionKey = ["sessions", user?.sub, sessionLocalDate];

  // Define query function using axios instance
  const deleteSet = () => api.delete<void>("sets/" + id).then(() => {});

  // Return tanstack query hook
  return useMutation<void, AxiosError, void, { previousSet: PerformedSet | undefined; performedExerciseId: string | undefined }>({
    mutationFn: deleteSet,
    onError: () => Alert.alert("Failed to delete set"),
    onMutate: async (_variables, context) => {
      await context.client.cancelQueries({ queryKey: sessionKey });
      const performedExercise = context.client
        .getQueryData<Session | null>(sessionKey)
        ?.performedExercises.find((exercise) => exercise.sets.some((set) => set.id === id));
      const previousSet = performedExercise?.sets.find((set) => set.id === id);

      context.client.setQueryData<Session | null>(
        sessionKey,
        (existingSession) =>
          existingSession && {
            ...existingSession,
            performedExercises: existingSession.performedExercises.map((exercise) =>
              exercise.id === performedExercise?.id ? { ...exercise, sets: exercise.sets.filter((set) => set.id !== id) } : exercise,
            ),
          },
      );
      return { previousSet, performedExerciseId: performedExercise?.id };
    },
    onSettled: (data, error, variables, onMutateResult, context) => {
      return context.client.invalidateQueries({ queryKey: sessionKey });
    },
  });
};
