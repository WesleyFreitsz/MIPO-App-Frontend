import React, { useContext } from "react";
import { Text, TextProps, TextStyle } from "react-native";
import { useTheme } from "../../theme/ThemeProvider";
import { ColorName, fontFamily, typeScale } from "../../theme/tokens";
import { SurfaceInk } from "./surfaceInk";

export type TextVariant =
  | "hero"
  | "screenTitle"
  | "section"
  | "cardTitle"
  | "body"
  | "bodyBold"
  | "caption"
  | "micro"
  | "label"
  | "button";

const variants: Record<TextVariant, TextStyle & { defaultColor: ColorName }> = {
  hero: { fontFamily: fontFamily.display, fontSize: typeScale.hero, lineHeight: 34, defaultColor: "text" },
  screenTitle: { fontFamily: fontFamily.display, fontSize: typeScale.screenTitle, lineHeight: 30, defaultColor: "text" },
  section: { fontFamily: fontFamily.displaySemi, fontSize: typeScale.section, lineHeight: 23, defaultColor: "text" },
  cardTitle: { fontFamily: fontFamily.displaySemi, fontSize: typeScale.cardTitle, lineHeight: 21, defaultColor: "text" },
  body: { fontFamily: fontFamily.body, fontSize: typeScale.body, lineHeight: 21, defaultColor: "text" },
  bodyBold: { fontFamily: fontFamily.bodyBold, fontSize: typeScale.body, lineHeight: 21, defaultColor: "text" },
  caption: { fontFamily: fontFamily.bodyBold, fontSize: typeScale.caption, lineHeight: 18, defaultColor: "muted" },
  micro: { fontFamily: fontFamily.bodyHeavy, fontSize: typeScale.micro, lineHeight: 16, defaultColor: "muted" },
  label: {
    fontFamily: fontFamily.bodyBlack,
    fontSize: typeScale.caption,
    lineHeight: 18,
    defaultColor: "muted",
  },
  button: { fontFamily: fontFamily.displaySemi, fontSize: 15, lineHeight: 20, defaultColor: "text" },
};

export interface MipoTextProps extends TextProps {
  variant?: TextVariant;
  color?: ColorName;
}

export function MipoText({ variant = "body", color, style, ...props }: MipoTextProps) {
  const { colors } = useTheme();
  const surfaceInk = useContext(SurfaceInk);
  const { defaultColor, ...variantStyle } = variants[variant];
  const colorName = color ?? defaultColor;
  const followsSurface = surfaceInk !== null && (colorName === "text" || colorName === "muted");
  return <Text {...props} style={[variantStyle, { color: followsSurface ? surfaceInk : colors[colorName] }, style]} />;
}
