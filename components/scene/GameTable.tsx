import React, { useMemo, useState } from "react";
import { Pressable, StyleProp, View, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";
import { haptic } from "../../motion/haptics";
import { useReducedMotion } from "../../motion/reducedMotion";
import { enteringFor } from "../../motion/StaggerIn";
import { springs } from "../../motion/tokens";
import { useTheme } from "../../theme/ThemeProvider";
import { ColorScheme, palettes, stroke } from "../../theme/tokens";
import { avatarTone } from "../ui/Avatar";
import { Character } from "../ui/Character";
import { CharacterName } from "../ui/characters";
import { Mood, PAWN, SCENE, chairSvg, dieSvg, pawnSpot, pawnSvg, roomSvg, tableSvg } from "./tableArt";

export const wallColors: Record<ColorScheme, Record<Mood, string>> = {
  light: { morning: "#F6E22D", afternoon: "#FBC23A", night: "#3A1530" },
  dark: { morning: "#4B3F12", afternoon: "#5A3413", night: "#3A1530" },
};

export function wallTextColor(scheme: ColorScheme, mood: Mood): string {
  return scheme === "dark" || mood === "night" ? palettes.dark.text : palettes.light.text;
}

const wood: Record<ColorScheme, { top: string; edge: string; grain: string }> = {
  light: { top: "#C98A4B", edge: "#E5AE6E", grain: "#A86C33" },
  dark: { top: "#9C6636", edge: "#C08A50", grain: "#7C4D24" },
};

const seats: { name: CharacterName; x: number; y: number; size: number; sitsWhen: number }[] = [
  { name: "monstro1", x: 82, y: 22, size: 118, sitsWhen: 1 },
  { name: "dado3", x: 168, y: 22, size: 112, sitsWhen: 0 },
  { name: "moeda2", x: 256, y: 26, size: 106, sitsWhen: 3 },
];

const MAX_PAWNS = 6;
const DIE_SIZE = 44;

export interface TablePerson {
  id: string;
  name: string;
}

function Die() {
  const reducedMotion = useReducedMotion();
  const [value, setValue] = useState(5);
  const lift = useSharedValue(0);
  const turn = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }, { rotate: `${turn.value}deg` }] }));
  const xml = useMemo(() => dieSvg(value), [value]);

  const roll = () => {
    haptic.tap();
    setValue((current) => ((current - 1 + 1 + Math.floor(Math.random() * 5)) % 6) + 1);
    if (reducedMotion) return;
    turn.value = 0;
    turn.value = withSpring(360, { damping: 16, stiffness: 120 });
    lift.value = withSequence(withTiming(-26, { duration: 170 }), withSpring(0, springs.pop));
  };

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Rolar o dado" accessibilityValue={{ text: `Saiu ${value}` }} accessibilityLiveRegion="polite" onPress={roll} hitSlop={6}>
      <Animated.View style={style}>
        <SvgXml xml={xml} width={DIE_SIZE} height={DIE_SIZE} />
      </Animated.View>
    </Pressable>
  );
}

interface GameTableProps {
  mood: Mood;
  people: TablePerson[];
  meId?: string;
  scale?: number;
  bleed?: number;
  style?: StyleProp<ViewStyle>;
}

export function GameTable({ mood, people, meId, scale = 1, bleed = 0, style }: GameTableProps) {
  const { scheme, colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const room = useMemo(() => roomSvg(mood), [mood]);
  const table = useMemo(() => tableSvg(mood), [mood]);
  const width = SCENE.width * scale;
  const height = SCENE.height * scale;
  const box = { position: "absolute", top: 0, left: "50%", marginLeft: -width / 2, width, height } as const;
  const pawns = people.slice(0, MAX_PAWNS).map((person, index) => ({ person, index, ...pawnSpot(index) }));
  const grain = wood[scheme];

  return (
    <View
      style={[{ height, overflow: bleed ? "visible" : "hidden" }, style]}
      accessible={false}
      accessibilityLabel={people.length === 0 ? "Mesa de jogo vazia" : `Na mesa: ${people.map((person) => person.name).join(", ")}`}
    >
      <View pointerEvents="none" style={box}>
        <SvgXml xml={room} width={width} height={height} />
        {seats.map((seat) =>
          people.length >= seat.sitsWhen ? (
            <Character
              key={seat.name}
              name={seat.name}
              size={seat.size * scale}
              motion={seat.sitsWhen === 0 ? "idle" : "none"}
              style={{ position: "absolute", left: seat.x * scale, top: seat.y * scale }}
            />
          ) : (
            <View key={seat.name} style={{ position: "absolute", left: (seat.x + seat.size / 2 - 32) * scale, top: 48 * scale }}>
              <SvgXml xml={chairSvg()} width={64 * scale} height={64 * scale} />
            </View>
          ),
        )}
      </View>

      <View
        pointerEvents="none"
        style={{ position: "absolute", top: SCENE.tableTop * scale, left: -bleed, right: -bleed, bottom: 0, backgroundColor: grain.top, borderTopWidth: stroke.thick, borderColor: colors.line }}
      >
        <View style={{ height: 7, backgroundColor: grain.edge }} />
        <View style={{ position: "absolute", top: "36%", left: 0, right: 0, height: 2, backgroundColor: grain.grain }} />
        <View style={{ position: "absolute", top: "74%", left: 0, right: 0, height: 2, backgroundColor: grain.grain }} />
      </View>

      <View pointerEvents="box-none" style={box}>
        <View pointerEvents="none">
          <SvgXml xml={table} width={width} height={height} />
        </View>
        {pawns
          .sort((a, b) => a.y - b.y)
          .map(({ person, index, x, y }) => (
            <Animated.View
              key={person.id}
              pointerEvents="none"
              entering={enteringFor(index, reducedMotion)}
              style={{ position: "absolute", left: (x - PAWN.width / 2) * scale, top: (y - 29) * scale }}
            >
              <SvgXml
                xml={pawnSvg(palettes.light[person.id === meId ? "red" : avatarTone(person.id)], person.id === meId)}
                width={PAWN.width * scale}
                height={PAWN.height * scale}
              />
            </Animated.View>
          ))}
        <View style={{ position: "absolute", left: 306 * scale, top: 150 * scale }}>
          <Die />
        </View>
      </View>
    </View>
  );
}
