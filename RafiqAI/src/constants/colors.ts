export const colors = {
  primary: "#F7B733",
  primarySoft: "#FFE4A3",
  primaryPale: "#FFF2CF",
  secondary: "#0B1F3A",
  secondarySoft: "#122943",
  background: "#FFF9EE",
  surface: "#FFFFFF",
  text: "#101828",
  mutedText: "#667085",
  border: "#E6E0D5",
  success: "#22C55E",
  danger: "#EF4444",
  ink: "#07111F",
  creamLine: "#F3E8D2",
  blue: "#2364AA",
  purple: "#7C63C7"
} as const;

export type AppColor = keyof typeof colors;
