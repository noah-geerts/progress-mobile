import FloatingModal, { floatingModalStyles } from "@/design/components/FloatingModal";
import { theme } from "@/design/theme";
import type { PerformedExercise } from "@/domain/PerformedExercise/PerformedExercise";
import { useGlobalContext } from "@/hooks/GlobalProvider";
import { useDeletePE } from "@/services/performedExerciseService";
import { useCreateSet } from "@/services/setService";
import { useRouter } from "expo-router";
import { Dumbbell, Ellipsis, History, Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

type PerformedExerciseMenuProps = {
  performedExercise: PerformedExercise;
};

export default function PerformedExerciseMenu({ performedExercise }: PerformedExerciseMenuProps) {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const menuStyle = [floatingModalStyles.content, { width: Math.min(240, width - 48) }];
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const { currentDay, exerciseHistoryMode, enterHistoryMode } = useGlobalContext();
  const localDate = currentDay.format("YYYY-MM-DD");
  const exerciseName = performedExercise.exercise.name;
  const { mutate: createSet } = useCreateSet(localDate, exerciseName);
  const { mutate: deletePE } = useDeletePE(performedExercise.id, localDate, exerciseName);

  function close() {
    setIsOpen(false);
    setIsConfirmingDelete(false);
  }

  function deleteExercise() {
    deletePE();
  }

  function addSet() {
    const lastPosition = performedExercise.sets.reduce((position, set) => Math.max(position, set.position), -1);

    createSet({ performedExerciseId: performedExercise.id, position: lastPosition + 1, reps: 1, weight: 0 });
  }

  function goToExercise() {
    router.navigate(`/exercises/${performedExercise.exercise.id}`);
    close();
  }

  return (
    <FloatingModal
      accessibilityLabel={`Options for ${performedExercise.exercise.name}`}
      button={
        <View style={styles.trigger}>
          <Ellipsis size={24} color={theme.primaryTextColor} />
        </View>
      }
      position="topRight"
      isOpen={isOpen}
      onOpen={() => setIsOpen(true)}
      onClose={close}
    >
      {isConfirmingDelete && exerciseHistoryMode.state === "OFF" ? (
        <View style={menuStyle}>
          <Text style={styles.confirmationText}>Are you sure you want to delete this exercise and all of its sets?</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              close();
              deleteExercise();
            }}
            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
          >
            <Text style={[styles.menuLabel, styles.deleteLabel]}>Delete Exercise</Text>
          </Pressable>
        </View>
      ) : (
        <View style={menuStyle}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              close();
              addSet();
            }}
            style={({ pressed }) => [styles.menuOption, pressed && styles.pressed]}
          >
            <Plus size={20} color={theme.primaryTextColor} />
            <Text style={styles.menuLabel}>Add new set</Text>
          </Pressable>
          {exerciseHistoryMode.state !== "ON" && (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void enterHistoryMode(performedExercise.id, () => close());
                }}
                disabled={exerciseHistoryMode.state === "PENDING"}
                style={({ pressed }) => [styles.menuOption, pressed && styles.pressed]}
              >
                {exerciseHistoryMode.state === "PENDING" ? (
                  <ActivityIndicator color={theme.primaryColor} />
                ) : (
                  <>
                    <History size={20} color={theme.primaryTextColor} />
                    <Text style={styles.menuLabel}>See last time</Text>
                  </>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={goToExercise}
                style={({ pressed }) => [styles.menuOption, pressed && styles.pressed]}
              >
                <>
                  <Dumbbell size={20} color={theme.primaryTextColor} />
                  <Text style={styles.menuLabel}>Exercise page</Text>
                </>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsConfirmingDelete(true)}
                style={({ pressed }) => [styles.menuOption, pressed && styles.pressed]}
              >
                <Trash2 size={20} color={theme.dangerColor} />
                <Text style={[styles.menuLabel, { color: theme.dangerColor }]}>Delete exercise</Text>
              </Pressable>
            </>
          )}
        </View>
      )}
    </FloatingModal>
  );
}

const styles = StyleSheet.create({
  trigger: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  menuOption: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 12,
  },
  menuLabel: {
    flex: 1,
    color: theme.primaryTextColor,
    fontSize: 16,
    fontWeight: "500",
  },
  confirmationText: {
    color: theme.primaryTextColor,
    fontSize: 16,
    lineHeight: 22,
    padding: 12,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: "rgba(225, 225, 225, 0.6)",
  },
  deleteLabel: {
    color: theme.dangerColor,
    textAlign: "center",
  },
  pressed: {
    backgroundColor: theme.backgroundPressed,
  },
});
