import PerformedExerciseMenu from "@/components/PerformedExerciseMenu";
import PerformedSetRow from "@/components/PerformedSetRow";
import { theme } from "@/design/theme";
import type { PerformedExercise } from "@/domain/PerformedExercise/PerformedExercise";
import { useGlobalContext } from "@/hooks/GlobalProvider";
import { ChevronLeft, ChevronRight, ChevronsRight } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

type PerformedExerciseCardProps = {
  performedExercise: PerformedExercise;
};

export default function PerformedExerciseCard({ performedExercise }: PerformedExerciseCardProps) {
  const { exerciseHistoryMode: mode, goToOlderPerformedExercise, goToNewerPerformedExercise, exitHistoryMode } = useGlobalContext();
  return (
    <View style={styles.card}>
      {mode.state === "ON" && mode.dates[mode.current].performedExerciseId === performedExercise.id && (
        <View style={styles.carousel}>
          <Text accessibilityLiveRegion="polite" style={styles.counter}>
            Previous {mode.current + 1} of {mode.dates.length}
          </Text>
          {mode.current < mode.dates.length - 1 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Older instance"
              onPress={goToOlderPerformedExercise}
              style={styles.arrow}
            >
              <ChevronLeft color={theme.backgroundColor} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Newer instance"
            onPress={goToNewerPerformedExercise}
            style={styles.arrow}
          >
            <ChevronRight color={theme.backgroundColor} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Return to original exercise"
            onPress={exitHistoryMode}
            style={styles.arrow}
          >
            <ChevronsRight color={theme.backgroundColor} />
          </Pressable>
        </View>
      )}
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {performedExercise.exercise.name}
        </Text>
        <PerformedExerciseMenu performedExercise={performedExercise} />
      </View>
      <View style={styles.sets}>
        {performedExercise.sets.map((set) => (
          <PerformedSetRow key={set.id} set={set} />
        ))}
      </View>
      {performedExercise.sets.length === 0 && <Text style={styles.emptyText}>No sets recorded.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  carousel: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.primaryColor,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingLeft: 16,
    paddingRight: 4,
    borderRadius: 24,
  },
  counter: {
    flex: 1,
    color: theme.backgroundColor,
    fontWeight: "600",
  },
  arrow: {
    width: theme.roundButtonSize,
    height: theme.roundButtonSize,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    backgroundColor: theme.backgroundColor,
    borderRadius: 0,
    paddingTop: 24,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 12,
    gap: 12,
  },
  title: {
    flex: 1,
    minWidth: 0,
    color: theme.primaryTextColor,
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 24,
  },
  emptyText: {
    color: theme.primarySelected,
    fontSize: 14,
    lineHeight: 21,
    marginLeft: 24,
  },
  sets: {
    gap: 4,
  },
});
