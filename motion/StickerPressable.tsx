import React, { useState } from "react";
import { Pressable, PressableProps, StyleProp, View, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { offset as offsets } from "../theme/tokens";
import { haptic } from "./haptics";
import { useReducedMotion } from "./reducedMotion";
import { PeelingCorner, StickerBase, StickerGloss } from "./Sticker";
import { springs } from "./tokens";

export interface StickerPressableProps extends Omit<PressableProps, "style" | "children"> {
  shadowOffset?: number;
  haptics?: "tap" | "select" | "none";
  touch?: "press" | "peel";
  radius: number;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function StickerPressable({
  shadowOffset = offsets.button,
  haptics = "tap",
  touch = "press",
  radius,
  style,
  faceStyle,
  children,
  testID,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...pressableProps
}: StickerPressableProps) {
  const reducedMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const [peeled, setPeeled] = useState(false);
  const peels = touch === "peel" && !reducedMotion;

  const faceAnimatedStyle = useAnimatedStyle(() =>
    peels
      ? { transform: [{ translateX: pressed.value * -2 }, { translateY: pressed.value * -3 }, { rotate: `${pressed.value * -0.6}deg` }] }
      : { transform: [{ translateX: pressed.value * shadowOffset }, { translateY: pressed.value * shadowOffset }, { rotate: "0deg" }] },
  );

  return (
    <Pressable
      {...pressableProps}
      testID={testID}
      disabled={disabled}
      style={style}
      onPressIn={(event) => {
        if (peels) setPeeled(true);
        pressed.value = withSpring(1, springs.press);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.value = withSpring(0, springs.press);
        onPressOut?.(event);
      }}
      onPress={(event) => {
        if (haptics !== "none") haptic[haptics]();
        onPress?.(event);
      }}
    >
      <View>
        <StickerBase shadowOffset={shadowOffset} radius={radius} testID={testID} />
        <Animated.View testID={testID ? `${testID}-face` : undefined} style={[{ borderRadius: radius }, faceStyle, faceAnimatedStyle]}>
          <StickerGloss radius={radius} glint={shadowOffset > offsets.small} />
          {children}
          {peeled ? <PeelingCorner progress={pressed} /> : null}
        </Animated.View>
      </View>
    </Pressable>
  );
}
