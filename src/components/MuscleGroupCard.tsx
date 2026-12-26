import { theme } from "@/design/theme";
import type { Exercise } from "@/domain/Exercise/Exercise";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Fragment } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export interface MuscleGroupWithExercises {
  id: string | null;
  name: string;
  exercises: Exercise[];
}

export default function MuscleGroupCard({ muscleGroup }: { muscleGroup: MuscleGroupWithExercises }) {
  const router = useRouter();
  const { id, name, exercises } = muscleGroup;

  return (
    <Pressable
      disabled={id === null}
      onPress={() => router.push({ pathname: "/exercises/muscle-groups/[id]", params: { id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{name}</Text>
          {id !== null && <ChevronRight color={theme.secondaryTextColor} size={18} />}
        </View>
        {id === null && (
          <Text style={styles.description}>We suggest adding a muscle group to these exercises so we can better analyze your progress</Text>
        )}
        {!exercises.length && <Text style={styles.description}>no exercises</Text>}
      </View>
      {exercises.map((exercise, index) => (
        <Fragment key={exercise.id}>
          {index > 0 && <View style={styles.separator} />}
          <Pressable
            onPress={() => router.push({ pathname: "/exercises/[id]", params: { id: exercise.id } })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Text style={styles.name}>{exercise.name}</Text>
            <ChevronRight color={theme.secondaryTextColor} size={18} />
          </Pressable>
        </Fragment>
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: theme.defaultPadding,
  },
  header: {
    paddingHorizontal: theme.defaultPadding,
    paddingBottom: 12,
    gap: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    flex: 1,
    ...theme.typography.cardTitle,
    lineHeight: 24,
  },
  description: {
    ...theme.typography.secondary,
    lineHeight: 21,
  },
  row: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: theme.defaultPadding,
  },
  pressed: {
    backgroundColor: theme.backgroundPressed,
  },
  name: {
    flex: 1,
    ...theme.typography.body,
  },
  separator: {
    backgroundColor: theme.borderColor,
    height: StyleSheet.hairlineWidth,
    marginHorizontal: theme.defaultPadding,
  },
});
