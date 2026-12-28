import { theme } from "@/design/theme";
import { useGetProjectedMaxOverTime } from "@/services/analytics.service";
import DateTimePicker from "@expo/ui/community/datetime-picker";
import dayjs from "dayjs";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { LineChart } from "react-native-chart-kit/v2";
import { Defs, FeDropShadow, Filter, G, Rect, Text as SvgText } from "react-native-svg";

const height = 220;
const dateFormat = "MMM D, YYYY";

export default function ProjectedMaxGraph({ exerciseId }: { exerciseId: string }) {
  const [from, setFrom] = useState(() => dayjs().subtract(1, "month").toDate());
  const [to, setTo] = useState(() => new Date());
  const [width, setWidth] = useState(0);
  const { data, isPending, isFetching, isError } = useGetProjectedMaxOverTime(
    exerciseId,
    dayjs(from).format("YYYY-MM-DD"),
    dayjs(to).format("YYYY-MM-DD"),
  );
  const maxes = data?.map((point) => point.max) ?? [];

  return (
    <View style={styles.card}>
      <Text style={theme.typography.cardTitle}>Strength over time</Text>
      <View style={styles.plot} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
        {isPending || isFetching || !width ? (
          <ActivityIndicator color={theme.primaryColor} />
        ) : isError ? (
          <Text style={theme.typography.secondary}>Could not load history.</Text>
        ) : !data.length ? (
          <Text style={theme.typography.secondary}>No sets in this date range.</Text>
        ) : (
          <LineChart
            data={data}
            width={width}
            height={height}
            xKey="day"
            yDomain={[Math.min(...maxes) * 0.75, Math.max(...maxes) * 1.2]}
            series={[{ yKey: "max", label: "expected 1rm", color: theme.primaryColor }]}
            labelStrategy="show"
            edgeLabelPolicy="shift"
            formatXLabel={(_, index) => (index === 0 || index === data.length - 1 ? dayjs(data[index].date).format(dateFormat) : "")}
            formatYLabel={() => ""}
            activeDot
            interaction="scrub"
            defaultSelectedIndex={data.length - 1}
            tooltip={{ width: 196, padding: 16 }}
            renderTooltip={({ index, x, y, width, height }) => (
              <G transform={`translate(${x}, ${y})`} pointerEvents="none">
                <Defs>
                  <Filter id="tooltipShadow" x="-10%" y="-25%" width="120%" height="150%">
                    <FeDropShadow dx={0} dy={2} stdDeviation={4} floodColor="black" floodOpacity={0.14} />
                  </Filter>
                </Defs>
                <Rect width={width} height={height} rx={14} fill="white" fillOpacity={0.95} filter="url(#tooltipShadow)" />
                <SvgText x={width / 2} y={25} textAnchor="middle" fontSize={14}>
                  {dayjs(data[index].date).format(dateFormat)}
                </SvgText>
                <SvgText x={width / 2} y={48} textAnchor="middle" fontSize={14} fontWeight="bold">
                  {`Expected 1RM: ${Number(data[index].max.toFixed(2))}`}
                </SvgText>
              </G>
            )}
            legend={false}
          />
        )}
      </View>
      <View style={styles.range}>
        <Text style={theme.typography.label}>from</Text>
        <DateTimePicker
          style={styles.picker}
          mode="date"
          display="compact"
          value={from}
          maximumDate={to}
          onValueChange={(_, date) => setFrom(date)}
        />
        <Text style={theme.typography.label}>to</Text>
        <DateTimePicker
          style={styles.picker}
          mode="date"
          display="compact"
          value={to}
          minimumDate={from}
          maximumDate={new Date()}
          onValueChange={(_, date) => setTo(date)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    margin: theme.defaultPadding,
    paddingTop: theme.defaultPadding,
  },
  plot: { height, justifyContent: "center", alignItems: "center" },
  picker: { width: 120 },
  range: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
