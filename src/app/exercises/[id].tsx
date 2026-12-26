import Header from "@/components/Header";
import MuscleGroupPicker from "@/components/MuscleGroupPicker";
import FloatingModal, { floatingModalStyles } from "@/design/components/FloatingModal";
import { theme } from "@/design/theme";
import { useDeleteExercise, useGetAllExercises, useUpdateExercise } from "@/services/exerciseService";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Trash2, X } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: exercises } = useGetAllExercises({ enabled: false });
  const { mutate: updateExercise, isPending: isUpdating } = useUpdateExercise(id);
  const { mutate: deleteExercise, isPending: isDeleting } = useDeleteExercise(id);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState<string | null>(null);
  const [deleteWidth, setDeleteWidth] = useState<number>();

  if (!exercises) return <Redirect href="/exercises" />;

  const exercise = exercises.find((item) => item.id === id);
  const name = exercise?.name ?? deleteName;

  function confirmDelete() {
    deleteExercise(undefined, {
      onSuccess: () => router.dismissTo("/exercises"),
      onError: () => setDeleteName(null),
    });
  }

  function handleBlur() {
    const name = draftName?.trim();
    setDraftName(null);
    if (exercise && name && name.length >= 3 && name.length <= 50) {
      updateExercise({ name, muscleGroupId: exercise.muscleGroup?.id ?? null });
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <Pressable style={styles.container} onPress={Keyboard.dismiss} disabled={draftName === null}>
        <Header>
          <Pressable
            pointerEvents={draftName === null ? "auto" : "none"}
            onPress={() => router.dismissTo("/exercises")}
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
          >
            <X color={theme.primaryTextColor} size={26} strokeWidth={2} />
          </Pressable>
          <Text numberOfLines={2} style={styles.title}>
            {name ?? "Exercise not found"}
          </Text>
        </Header>
        {name !== null && (
          <View style={[styles.fieldRow, { marginTop: insets.top + 65 + 12 }]}>
            <Text style={styles.label}>name</Text>
            <TextInput
              editable={!isUpdating && !isDeleting}
              value={draftName ?? name}
              onFocus={() => setDraftName("")}
              onChangeText={setDraftName}
              onBlur={handleBlur}
              returnKeyType="done"
              style={styles.input}
            />
          </View>
        )}
        {exercise && (
          <View
            style={[styles.fieldRow, { marginTop: 12 }]}
            pointerEvents={draftName === null && !isUpdating && !isDeleting ? "auto" : "none"}
          >
            <Text style={styles.label}>muscle group</Text>
            <MuscleGroupPicker
              value={exercise.muscleGroup}
              onSelect={(muscleGroupId: string) => updateExercise({ name: exercise.name, muscleGroupId })}
            />
          </View>
        )}
        {name !== null && (
          <View
            style={styles.deleteContainer}
            onLayout={({ nativeEvent }) => setDeleteWidth(nativeEvent.layout.width)}
            pointerEvents={draftName === null && !isUpdating ? "auto" : "none"}
          >
            <FloatingModal
              accessibilityLabel="delete exercise"
              position="topLeft"
              isOpen={deleteName !== null}
              onOpen={() => setDeleteName(name)}
              onClose={() => {
                if (!isDeleting) setDeleteName(null);
              }}
              button={
                <View style={[styles.deleteButton, { width: deleteWidth }]}>
                  <Trash2 size={20} color={theme.dangerColor} />
                  <Text style={styles.deleteLabel}>delete exercise</Text>
                </View>
              }
            >
              <View style={[floatingModalStyles.content, { width: deleteWidth }]}>
                <Text style={styles.confirmation}>Are you sure you want to delete {name}?</Text>
                <Pressable
                  disabled={isDeleting}
                  onPress={confirmDelete}
                  style={({ pressed }) => [styles.confirmButton, pressed && styles.confirmPressed]}
                >
                  {isDeleting ? <ActivityIndicator color={theme.dangerColor} /> : <Text style={styles.deleteLabel}>confirm</Text>}
                </Pressable>
              </View>
            </FloatingModal>
          </View>
        )}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.backgroundColor,
  },
  backButton: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderWidth: 0.7,
    borderColor: "white",
    borderRadius: 24,
    height: theme.roundButtonSize,
    justifyContent: "center",
    shadowColor: "black",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    width: theme.roundButtonSize,
  },
  backButtonPressed: {
    backgroundColor: theme.backgroundPressed,
    transform: [{ scale: 1.06 }],
  },
  title: {
    ...theme.typography.pageTitle,
    flex: 1,
    lineHeight: 21,
    marginRight: theme.roundButtonSize,
    paddingHorizontal: 8,
    textAlign: "center",
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.defaultPadding,
    gap: 16,
  },
  label: theme.typography.label,
  input: {
    ...theme.typography.body,
    flex: 1,
    textAlign: "left",
    backgroundColor: theme.surfaceColor,
    borderRadius: 999,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  deleteContainer: {
    marginHorizontal: theme.defaultPadding,
    marginTop: theme.defaultPadding,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.surfaceColor,
    borderRadius: 22,
    minHeight: 44,
    gap: 8,
  },
  deleteLabel: theme.typography.danger,
  confirmation: {
    ...theme.typography.body,
    lineHeight: 22,
    padding: 12,
    textAlign: "center",
  },
  confirmButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: theme.surfaceColor,
  },
  confirmPressed: {
    backgroundColor: theme.backgroundPressed,
  },
});
