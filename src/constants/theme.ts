
export type ThemeMode = "light" | "dark";

export const lightTheme = {
  mode: "light" as const,

  colors: {
    background: "#F8F7FF",
    surface: "#FFFFFF",
    surfaceSecondary: "#F0EDFF",
    surfaceElevated: "#FFFFFF",

    primary: "#7546E8",
    primaryDark: "#5930C5",
    primaryLight: "#EAE2FF",
    secondary: "#A78BFA",

    accent: "#F0ABFC",
    accentBlue: "#60A5FA",

    text: "#211A35",
    textSecondary: "#77718A",
    textMuted: "#A6A0B5",

    border: "#E8E3F2",
    input: "#F5F2FC",

    success: "#16A878",
    warning: "#F59E0B",
    danger: "#EF4444",

    tabBar: "#FFFFFF",
    tabBarInactive: "#A6A0B5",

    overlay: "rgba(25, 15, 50, 0.45)",
  },
};

export const darkTheme = {
  mode: "dark" as const,

  colors: {
    background: "#100D1D",
    surface: "#1B162B",
    surfaceSecondary: "#28203D",
    surfaceElevated: "#241D37",

    primary: "#A78BFA",
    primaryDark: "#8B5CF6",
    primaryLight: "#38265D",
    secondary: "#C4B5FD",

    accent: "#E879F9",
    accentBlue: "#60A5FA",

    text: "#F5F3FF",
    textSecondary: "#B5ADC9",
    textMuted: "#817991",

    border: "#352B49",
    input: "#211A32",

    success: "#34D399",
    warning: "#FBBF24",
    danger: "#F87171",

    tabBar: "#1B162B",
    tabBarInactive: "#817991",

    overlay: "rgba(0, 0, 0, 0.65)",
  },
};

export type AppTheme =
  | typeof lightTheme
  | typeof darkTheme;
