import PerformedExerciseMenu from "@/components/PerformedExerciseMenu";
import PerformedSetRow from "@/components/PerformedSetRow";
import { theme } from "@/design/theme";
import type { PerformedExercise } from "@/domain/PerformedExercise/PerformedExercise";
import { useGlobalContext } from "@/hooks/GlobalProvider";
import { ChevronLeft, ChevronRight, ChevronsRight, X } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

type PerformedExerciseCardProps = {
  performedExercise: PerformedExercise;
};

export default function PerformedExerciseCard({ performedExercise }: PerformedExerciseCardProps) {
  const {
    exerciseHistoryMode: mode,
    goToOlderPerformedExercise,
    goToNewerPerformedExercise,
    gotToOriginalPerformedExercise,
    exitHistoryMode,
  } = useGlobalContext();
  return (
    <View style={styles.card}>
      {mode.state === "ON" && mode.instances[mode.current].performedExerciseId === performedExercise.id && (
        <View style={styles.carousel}>
          <Text style={styles.counter}>{mode.current > 0 ? `Previous ${mode.current} of ${mode.instances.length - 1}` : "Current"}</Text>
          {mode.current < mode.instances.length - 1 && (
            <Pressable onPress={goToOlderPerformedExercise} style={({ pressed }) => [styles.arrow, pressed && styles.arrowPressed]}>
              <ChevronLeft color={theme.backgroundColor} />
            </Pressable>
          )}
          {mode.current > 0 && (
            <Pressable onPress={goToNewerPerformedExercise} style={({ pressed }) => [styles.arrow, pressed && styles.arrowPressed]}>
              <ChevronRight color={theme.backgroundColor} />
            </Pressable>
          )}
          {mode.current > 0 ? (
            <Pressable onPress={gotToOriginalPerformedExercise} style={({ pressed }) => [styles.arrow, pressed && styles.arrowPressed]}>
              <ChevronsRight color={theme.backgroundColor} />
            </Pressable>
          ) : (
            <Pressable onPress={exitHistoryMode} style={({ pressed }) => [styles.arrow, pressed && styles.arrowPressed]}>
              <X color={theme.backgroundColor} />
            </Pressable>
          )}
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
    marginHorizontal: theme.defaultPadding,
    marginBottom: 12,
    paddingLeft: theme.defaultPadding,
    paddingRight: 4,
    borderRadius: 24,
  },
  counter: {
    flex: 1,
    ...theme.typography.inverseBody,
  },
  arrow: {
    width: theme.roundButtonSize,
    height: theme.roundButtonSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 100,
  },
  arrowPressed: {
    backgroundColor: theme.primaryPressed,
  },
  card: {
    backgroundColor: theme.backgroundColor,
    borderRadius: 0,
    paddingVertical: theme.defaultPadding,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.defaultPadding,
    marginBottom: 12,
    gap: 12,
  },
  title: {
    flex: 1,
    minWidth: 0,
    ...theme.typography.cardTitle,
    lineHeight: 24,
  },
  emptyText: {
    ...theme.typography.secondary,
    lineHeight: 21,
    marginLeft: theme.defaultPadding,
  },
  sets: {
    gap: 4,
  },
});
