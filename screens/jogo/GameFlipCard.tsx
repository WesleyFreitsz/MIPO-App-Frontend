import React, { useCallback, useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { RotateCw } from "lucide-react-native";
import { Easing, useSharedValue, withTiming } from "react-native-reanimated";
import { Character, MipoText } from "../../components/ui";
import { haptic } from "../../motion/haptics";
import { useReducedMotion } from "../../motion/reducedMotion";
import { StickerBase, StickerGloss } from "../../motion/Sticker";
import { TwoSided } from "../../motion/TwoSided";
import { useTheme } from "../../theme/ThemeProvider";
import { offset, palettes, radius, stroke } from "../../theme/tokens";

export const FLIP_CARD_HEIGHT = 184;
const WIDTH = 136;
const FLIP_MS = 520;

interface GameFlipCardProps {
  name: string;
  imageUrl?: string | null;
  facts: { label: string; value: string }[];
}

export function GameFlipCard({ name, imageUrl, facts }: GameFlipCardProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [showsFacts, setShowsFacts] = useState(false);
  const angle = useSharedValue(reducedMotion ? 0 : 180);

  const turnTo = useCallback(
    (degrees: number) => {
      angle.value = reducedMotion ? degrees : withTiming(degrees, { duration: FLIP_MS, easing: Easing.bezier(0.16, 1, 0.3, 1) });
    },
    [angle, reducedMotion],
  );

  useEffect(() => turnTo(0), [turnTo]);

  const flip = () => {
    haptic.tap();
    turnTo(showsFacts ? 0 : 180);
    setShowsFacts(!showsFacts);
  };

  const card = (backgroundColor: string, children: React.ReactNode) => (
    <View style={{ width: WIDTH, height: FLIP_CARD_HEIGHT }}>
      <StickerBase shadowOffset={offset.card} radius={radius.tile} />
      <View style={{ flex: 1, borderRadius: radius.tile, borderWidth: stroke.thick, borderColor: colors.line, backgroundColor, overflow: "hidden" }}>
        {children}
        <StickerGloss radius={radius.tile} />
      </View>
    </View>
  );

  const front = card(
    palettes.light.yellow,
    imageUrl ? (
      <Image source={{ uri: imageUrl }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
    ) : (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "space-between", paddingVertical: 14, paddingHorizontal: 8 }}>
        <Character name="peao5" size={92} motion="none" />
        <MipoText variant="section" color="onColor" numberOfLines={2} style={{ textAlign: "center" }}>
          {name}
        </MipoText>
      </View>
    ),
  );

  const back = card(
    palettes.light.paper,
    <View style={{ flex: 1, justifyContent: "center", gap: 10, padding: 12 }}>
      {facts.map((fact) => (
        <View key={fact.label}>
          <MipoText variant="cardTitle" numberOfLines={2} style={{ color: palettes.light.text }}>
            {fact.value}
          </MipoText>
          <MipoText variant="micro" style={{ color: palettes.light.muted }}>
            {fact.label}
          </MipoText>
        </View>
      ))}
    </View>,
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={showsFacts ? `${facts.map((fact) => `${fact.label}: ${fact.value}`).join(", ")}. Virar a carta` : `Capa de ${name}. Virar a carta`}
      onPress={flip}
      style={{ transform: [{ rotate: "-3deg" }] }}
    >
      <TwoSided angle={angle} front={front} back={back} />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: -14,
          bottom: -10,
          width: 34,
          height: 34,
          borderRadius: 17,
          borderWidth: stroke.regular,
          borderColor: colors.line,
          backgroundColor: palettes.light.lime,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <RotateCw size={16} color={palettes.light.text} strokeWidth={2.6} />
      </View>
    </Pressable>
  );
}
