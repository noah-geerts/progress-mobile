import SwipeToDelete from "@/design/components/SwipeToDelete";
import { theme } from "@/design/theme";
import type { PerformedSet } from "@/domain/PerformedSet/PerformedSet";
import { useCurrentDay } from "@/hooks/CurrentDayProvider";
import { useDeleteSet, useUpdateSet } from "@/services/setService";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

type PerformedSetRowProps = {
  set: PerformedSet;
};

export default function PerformedSetRow({ set }: PerformedSetRowProps) {
  const { currentDay } = useCurrentDay();
  const { mutate: updateSet } = useUpdateSet(set.id, currentDay.format("YYYY-MM-DD"));
  const { mutateAsync: deleteSet } = useDeleteSet(set.id, currentDay.format("YYYY-MM-DD"));

  const [draftWeight, setDraftWeight] = useState<string | null>(null);
  const [draftReps, setDraftReps] = useState<string | null>(null);

  function handleBlur() {
    const weight = draftWeight?.trim() ? Number(draftWeight.replace(",", ".")) : set.weight;
    const reps = draftReps === null ? set.reps : Number(draftReps.replace(",", "."));

    setTimeout(() => {
      setDraftWeight(null);
      setDraftReps(null);
    }, 50);
    updateSet({
      weight: Number.isFinite(weight) ? weight : set.weight,
      reps: Number.isInteger(reps) && reps > 0 ? reps : set.reps,
    });
  }

  return (
    <SwipeToDelete onDelete={() => deleteSet()}>
      <View style={styles.row}>
        <View style={[styles.metric, styles.weightMetric]}>
          <Text style={styles.label}>weight</Text>
          <TextInput
            accessibilityLabel={"weight"}
            value={draftWeight ?? String(set.weight)}
            onChangeText={setDraftWeight}
            keyboardType="decimal-pad"
            style={styles.input}
            onBlur={handleBlur}
          />
        </View>
        <View style={styles.metric}>
          <Text style={styles.label}>reps</Text>
          <TextInput
            accessibilityLabel={"reps"}
            value={draftReps ?? String(set.reps)}
            onChangeText={setDraftReps}
            keyboardType="number-pad"
            style={styles.input}
            onBlur={handleBlur}
          />
        </View>
      </View>
    </SwipeToDelete>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 24,
    paddingRight: 24,
    columnGap: 16,
  },
  metric: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  weightMetric: {
    flex: 1.3,
  },
  label: {
    color: theme.primarySelected,
    fontSize: 13,
    fontWeight: "500",
    flexShrink: 1,
  },
  input: {
    textAlign: "center",
    fontVariant: ["tabular-nums"],
    flex: 1,
    minWidth: 0,
    backgroundColor: theme.surfaceColor,
    borderRadius: 999,
    minHeight: 36,
    color: theme.primaryTextColor,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 16,
  },
});
