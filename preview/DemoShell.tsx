import React, { useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { RotateCcw, Smartphone, Tablet } from "lucide-react-native";
import { Button, Character, CharacterName, MipoText } from "../components/ui";
import { wallColors, wallTextColor } from "../components/scene/GameTable";
import { moodAt } from "../components/scene/tableArt";
import { ThemeProvider, useMipoFonts, useTheme } from "../theme";
import { fontFamily, stroke } from "../theme/tokens";

type Device = "phone" | "tablet";

const PANEL_WIDTH = 400;
const GUTTER = 48;
const BEZEL = 12;
const frames: Record<Device, { width: number; height: number; radius: number; query: string; title: string }> = {
  phone: { width: 390, height: 800, radius: 44, query: "app=1", title: "App da Mipo no celular" },
  tablet: { width: 1024, height: 768, radius: 28, query: "app=1&tela=equipe", title: "Painel de pedidos da Mipo no tablet" },
};

const suggestions: { character: CharacterName; text: string }[] = [
  { character: "pocao2", text: "Peça um café no cardápio e acompanhe a comanda até a entrega." },
  { character: "carta2", text: "Mande mensagem para o JP em Social. Ele responde." },
  { character: "moeda2", text: "Abra o tablet da equipe: um pedido novo chega sozinho." },
];

function Shell() {
  const { colors, scheme } = useTheme();
  const window = useWindowDimensions();
  const [device, setDevice] = useState<Device>("phone");
  const [session, setSession] = useState(0);
  const mood = moodAt(new Date().getHours());
  const wall = wallColors[scheme][mood];
  const ink = wallTextColor(scheme, mood);
  const frame = frames[device];
  const panelWidth = window.width >= 1200 ? PANEL_WIDTH : 340;
  const width = Math.min(frame.width, window.width - panelWidth - GUTTER * 3 - BEZEL * 2);
  const height = Math.min(frame.height, window.height - GUTTER * 2 - BEZEL * 2);

  return (
    <View style={{ flex: 1, backgroundColor: wall }}>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "18%", backgroundColor: scheme === "dark" ? "#9C6636" : "#C98A4B", borderTopWidth: stroke.thick, borderColor: colors.line }}>
        <View style={{ height: 8, backgroundColor: scheme === "dark" ? "#C08A50" : "#E5AE6E" }} />
      </View>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: GUTTER, paddingHorizontal: GUTTER }}>
        <ScrollView style={{ width: panelWidth, flexGrow: 0, maxHeight: window.height - 16 }} contentContainerStyle={{ paddingRight: 8, paddingBottom: 8 }}>
          <MipoText
            accessibilityRole="header"
            style={{ fontFamily: fontFamily.display, fontSize: panelWidth === PANEL_WIDTH ? 88 : 72, lineHeight: panelWidth === PANEL_WIDTH ? 92 : 76, letterSpacing: -3, color: colors.red, textShadowColor: ink, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0.1 }}
          >
            mipo
          </MipoText>
          <MipoText variant="section" style={{ color: ink, marginTop: 4 }}>
            O app de uma loja de jogos de tabuleiro em Londrina: comanda, chat, eventos e o painel da equipe.
          </MipoText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 16 }}>
            <Button label="Celular do cliente" icon={Smartphone} variant={device === "phone" ? "red" : "ghost"} onPress={() => setDevice("phone")} />
            <Button label="Tablet da equipe" icon={Tablet} variant={device === "tablet" ? "red" : "ghost"} onPress={() => setDevice("tablet")} />
          </View>
          <View style={{ gap: 12, marginTop: 18, padding: 16, borderRadius: 20, borderWidth: stroke.regular, borderColor: colors.line, backgroundColor: colors.surface }}>
            {suggestions.map((item) => (
              <View key={item.character} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Character name={item.character} size={48} motion="none" />
                <MipoText variant="body" style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>
                  {item.text}
                </MipoText>
              </View>
            ))}
            <Button label="Recomeçar a demonstração" icon={RotateCcw} variant="ghost" size="sm" onPress={() => setSession((current) => current + 1)} />
          </View>
          <MipoText variant="body" style={{ marginTop: 14, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: colors.surface }}>
            Dados inventados. Projeto de portfólio, sem fins comerciais.
          </MipoText>
        </ScrollView>

        <View>
          <View style={{ position: "absolute", top: 10, left: 10, right: -10, bottom: -10, borderRadius: frame.radius, backgroundColor: colors.shadow, opacity: 0.45 }} />
          <View style={{ padding: BEZEL, borderRadius: frame.radius, backgroundColor: "#1E1414" }}>
            <iframe
              key={`${device}-${session}`}
              src={`?${frame.query}`}
              title={frame.title}
              style={{ display: "block", width, height, border: 0, borderRadius: frame.radius - BEZEL, backgroundColor: colors.bg }}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function ShellWhenReady() {
  return useMipoFonts() ? <Shell /> : null;
}

export default function DemoShell() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ShellWhenReady />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
