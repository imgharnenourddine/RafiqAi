import { TextStyle } from "react-native";

export const fontFamily = {
  body: "System",
  rounded: "System",
  mono: "Courier"
};

export const typography = {
  hero: {
    fontSize: 42,
    lineHeight: 48,
    fontWeight: "800" as TextStyle["fontWeight"]
  },
  h1: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800" as TextStyle["fontWeight"]
  },
  h2: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800" as TextStyle["fontWeight"]
  },
  h3: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "800" as TextStyle["fontWeight"]
  },
  body: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "400" as TextStyle["fontWeight"]
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600" as TextStyle["fontWeight"]
  }
};
