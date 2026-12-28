import { useAnalytics } from "@/hooks/AnalyticsProvider";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useAuth0 } from "react-native-auth0";

type CubeRow = {
  "session.date.day": string;
  "performed_set.projected_max": string | number;
};

export function useGetProjectedMaxOverTime(exerciseId: string, fromDate: string, toDate: string) {
  const analytics = useAnalytics();
  const { user } = useAuth0();

  async function getProjectedMaxOverTime(signal: AbortSignal) {
    const { data } = await analytics.post<{ data?: CubeRow[]; error?: string }>("load", {
      query: {
        measures: ["performed_set.projected_max"],
        timeDimensions: [{ dimension: "session.date", granularity: "day", dateRange: [fromDate, toDate] }],
        filters: [{ member: "exercise.id", operator: "equals", values: [exerciseId] }],
        order: { "session.date": "asc" },
      },
    }, { signal });

    if (!Array.isArray(data.data)) throw new Error(data.error ?? "Invalid Cube response");
    return data.data.map((row) => {
      const date = row["session.date.day"].slice(0, 10);
      const value = row["performed_set.projected_max"];
      const max = Number(value);
      if (!dayjs(date).isValid() || value == null || value === "" || !Number.isFinite(max)) {
        throw new Error("Invalid projected max data");
      }
      return { day: dayjs(date).diff(fromDate, "day"), date, max };
    });
  }

  return useQuery({
    queryKey: ["projectedMax", user?.sub, exerciseId, fromDate, toDate],
    queryFn: ({ signal }) => getProjectedMaxOverTime(signal),
    enabled: !!user,
    retry: (attempt, error) => error.message === "Continue wait" && attempt < 5,
  });
}
