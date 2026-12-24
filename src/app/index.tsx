import DashboardHeader from "@/components/DashboardHeader";
import PerformedExerciseCard from "@/components/PerformedExerciseCard";
import { theme } from "@/design/theme";
import type { PerformedExercise } from "@/domain/PerformedExercise/PerformedExercise";
import { useGlobalContext } from "@/hooks/GlobalProvider";
import { useGetAllExercises } from "@/services/exerciseService";
import { useGetSession } from "@/services/sessionService";
import { useEffect, useRef } from "react";
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function Index() {
  const { currentDay, exerciseHistoryMode, exitHistoryMode } = useGlobalContext();

  const localDate = currentDay.format("YYYY-MM-DD");
  const { data: session, isLoading, error } = useGetSession(localDate);

  const listRef = useRef<FlatList<PerformedExercise>>(null);

  const insets = useSafeAreaInsets();
  const topBuffer = insets.top + 40;
  const bottomBuffer = insets.bottom + 50;

  useEffect(() => {
    if (exerciseHistoryMode.state === "ON" && !isLoading) {
      const historicalPerformedExercise = exerciseHistoryMode.instances[exerciseHistoryMode.current];
      const targetIndex = session?.performedExercises.findIndex((pe) => pe.id === historicalPerformedExercise.performedExerciseId) ?? -1;
      if (targetIndex === -1) {
        Alert.alert("Tried to enter history mode but couldn't find the prior instance of the exercise.");
        exitHistoryMode();
      }
    }
  }, [session, isLoading, exitHistoryMode, exerciseHistoryMode]);

  const exercises = useGetAllExercises(); // TODO: remove this once I have an exercise page and actual logic for fetching/modifying exercises.
  // This just so all the existing exercises are in my cache so I can display the correct cached one when I eagerly create a PE

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <DashboardHeader />
      {isLoading ? (
        <ActivityIndicator color={theme.primaryColor} style={{ marginTop: topBuffer }} />
      ) : error ? (
        <Text style={[styles.statusText, { marginTop: topBuffer }]}>Could not load session: {error.message}</Text>
      ) : session == null ? (
        <Text style={[styles.statusText, { marginTop: topBuffer }]}>no session</Text>
      ) : (
        <KeyboardAvoidingView style={styles.container} behavior="padding">
          <FlatList
            key={localDate}
            initialNumToRender={1}
            maxToRenderPerBatch={1}
            updateCellsBatchingPeriod={50}
            windowSize={3}
            ref={listRef}
            data={session.performedExercises}
            keyExtractor={(performedExercise) => performedExercise.id}
            renderItem={({ item, index }) => (
              <View
                onLayout={() => {
                  if (
                    exerciseHistoryMode.state === "ON" &&
                    item.id === exerciseHistoryMode.instances[exerciseHistoryMode.current].performedExerciseId
                  )
                    requestAnimationFrame(() => {
                      listRef.current?.scrollToIndex({ index, viewPosition: 0.5 });
                    });
                }}
              >
                {index !== 0 && <View style={styles.divider}></View>}
                <PerformedExerciseCard performedExercise={item} />
              </View>
            )}
            contentContainerStyle={[
              styles.content,
              { paddingTop: topBuffer, paddingBottom: exerciseHistoryMode.state === "OFF" ? bottomBuffer : 16 },
            ]}
            contentInsetAdjustmentBehavior="never"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="never"
            keyboardDismissMode="on-drag"
          />
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pending: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  container: {
    backgroundColor: theme.backgroundColor,
    flex: 1,
  },
  content: {
    backgroundColor: theme.backgroundColor,
  },
  divider: {
    backgroundColor: theme.surfaceColor,
    height: 8,
  },
  statusText: {
    color: theme.secondaryTextColor,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 57 + 24,
    textAlign: "center",
  },
  loadingIndicator: {
    marginTop: 57 + 24,
  },
});
