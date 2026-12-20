import DashboardHeader from "@/components/DashboardHeader";
import PerformedExerciseCard from "@/components/PerformedExerciseCard";
import { theme } from "@/design/theme";
import type { PerformedExercise } from "@/domain/PerformedExercise/PerformedExercise";
import { useCurrentDay } from "@/hooks/CurrentDayProvider";
import { useGetAllExercises } from "@/services/exerciseService";
import { useGetSession } from "@/services/sessionService";
import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { useRef } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function Index() {
  const { scrollToBottom } = useLocalSearchParams<{ scrollToBottom?: string }>();
  const router = useRouter();
  const isFocused = useIsFocused();
  const listRef = useRef<FlatList<PerformedExercise>>(null);
  const listSize = useRef({ height: 0, contentHeight: 0 });
  const { currentDay } = useCurrentDay();
  const insets = useSafeAreaInsets();
  const localDate = currentDay.format("YYYY-MM-DD");
  const { data: session, isLoading } = useGetSession(localDate);
  const topBuffer = insets.top + 40;
  const bottomBuffer = insets.bottom + 50;

  const exercises = useGetAllExercises(); // TODO: remove this once I have an exercise page and actual logic for fetching/modifying exercises.
  // This just so all the existing exercises are in my cache so I can display the correct cached one when I eagerly create a PE

  useFocusEffect(() => {
    if (scrollToBottom === "true") {
      router.setParams({ scrollToBottom: undefined });
      delayedScrollToListBottom();
    }
  });

  function delayedScrollToListBottom() {
    setTimeout(() => {
      scrollToListBottom();
    }, 200);
  }

  function scrollToListBottom() {
    if (isFocused && listSize.current.height > 0) {
      listRef.current?.scrollToOffset({
        offset: Math.max(0, listSize.current.contentHeight - listSize.current.height),
        animated: false,
      });
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <DashboardHeader />
      {isLoading ? (
        <ActivityIndicator accessibilityLabel="Loading session" color={theme.primaryColor} style={{ marginTop: topBuffer }} />
      ) : session === undefined ? (
        <Text style={[styles.statusText, { marginTop: topBuffer }]}>no session</Text>
      ) : (
        <KeyboardAvoidingView style={styles.container} behavior="padding">
          <FlatList
            key={localDate}
            ref={listRef}
            data={session.performedExercises}
            onLayout={({ nativeEvent }) => {
              listSize.current.height = nativeEvent.layout.height;
            }}
            onContentSizeChange={(_, height) => {
              listSize.current.contentHeight = height;
            }}
            keyExtractor={(performedExercise) => performedExercise.id}
            renderItem={({ item, index }) => (
              <>
                {index !== 0 && <View style={styles.divider}></View>}
                <PerformedExerciseCard performedExercise={item} onAddSet={delayedScrollToListBottom} />
              </>
            )}
            contentContainerStyle={[styles.content, { paddingTop: topBuffer, paddingBottom: bottomBuffer }]}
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
