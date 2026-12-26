const colors = {
  primaryTextColor: "black",
  secondaryTextColor: "#868686",
  primarySelected: "#4b4b4b",
  backgroundColor: "white",
  dangerColor: "#e52319",
};

const body = { fontSize: 14, fontWeight: "400", color: colors.primaryTextColor } as const;
const large = { ...body, fontSize: 16 } as const;

const typography = {
  body,
  large,
  pageTitle: { ...large, fontWeight: "600" },
  cardTitle: { ...large, fontWeight: "700" },
  label: { ...body, fontWeight: "500", color: colors.primarySelected },
  secondary: { ...body, color: colors.secondaryTextColor },
  inverseBody: { ...body, color: colors.backgroundColor },
  danger: { ...large, color: colors.dangerColor },
} as const;

export interface Theme {
  defaultPadding: number;
  typography: typeof typography;
  primaryColor: string;
  primaryPressed: string;
  primarySelected: string;
  backgroundColor: string;
  surfaceColor: string;
  backgroundPressed: string;
  backgroundSelected: string;
  primaryTextColor: string;
  secondaryTextColor: string;
  dangerColor: string;
  borderColor: string;
  roundButtonSize: number;
}

export const theme: Theme = {
  ...colors,
  defaultPadding: 20,
  typography,
  primaryColor: "black",
  primaryPressed: "#333333",
  surfaceColor: "#f1f3f6",
  backgroundPressed: "rgba(235, 235, 235, 1)",
  backgroundSelected: "rgba(225, 225, 225, 1)",
  borderColor: "#e5ebe7",
  roundButtonSize: 44,
};
