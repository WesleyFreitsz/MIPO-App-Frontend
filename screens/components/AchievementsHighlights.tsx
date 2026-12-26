import React, { useEffect, useState } from "react";
import { Image, Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Lock, Star, X } from "lucide-react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import {
  BottomSheet,
  Button,
  Card,
  CardTone,
  Character,
  CharacterMotion,
  CharacterName,
  Chip,
  IconButton,
  MipoText,
  SCREEN_PADDING,
  SectionHeader,
  Skeleton,
  showAlert,
} from "../../components/ui";
import { AchievementToken } from "../../components/scene/AchievementToken";
import { haptic } from "../../motion/haptics";
import { errorMessage } from "../../services/errors";
import { useTheme } from "../../theme/ThemeProvider";
import { stroke } from "../../theme/tokens";

interface Raridade {
  id?: string;
  name: string;
  color?: string | null;
}

interface Conquista {
  id: string;
  title: string;
  icon?: string | null;
  description?: string | null;
  condition?: string | null;
  rarity?: Raridade | null;
  isObtained?: boolean;
  isHighlighted?: boolean;
  obtainedPercentage?: number | string | null;
  progress?: { current: number; target: number } | null;
}

interface RaridadeGroup {
  name: string;
  color: string | null;
  items: Conquista[];
}

interface Props {
  userId: string;
  isOwnProfile?: boolean;
  triggerOpenAll?: number;
}

const TOKEN_SIZE = 88;
const TROFEUS: CharacterName[] = ["trofeu1", "trofeu2", "trofeu3", "trofeu4", "trofeu5", "trofeu6"];
const DEFAULT_RARIDADE_NAME = "Padrão";

const RARIDADE_TONES: Record<string, CardTone> = {
  comum: "neutral",
  common: "neutral",
  rara: "teal",
  raro: "teal",
  rare: "teal",
  epica: "lime",
  epico: "lime",
  epic: "lime",
  lendaria: "pink",
  lendario: "pink",
  legendary: "pink",
};

function normalizeRaridadeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();
}

function raridadeTone(raridade: Raridade | null | undefined): CardTone {
  if (!raridade?.name) return "neutral";
  return RARIDADE_TONES[normalizeRaridadeName(raridade.name)] ?? "neutral";
}

const CONDITION_DESCRIPTIONS: Record<string, (target: number) => string> = {
  "evento.checkin": (target) => `Faça check-in em ${target} ${target === 1 ? "evento" : "eventos"}.`,
  "user.amigos": (target) => `Tenha ${target} ${target === 1 ? "amigo" : "amigos"} no Mipo.`,
  "loja.visitas": (target) => `Faça check-in na loja ${target} ${target === 1 ? "vez" : "vezes"}.`,
};

function describeConquista(conquista: Conquista): string {
  if (conquista.description) return conquista.description;
  const parts = conquista.condition?.split(".") ?? [];
  const target = Number(parts.pop());
  const describe = CONDITION_DESCRIPTIONS[parts.join(".")];
  if (describe && Number.isFinite(target)) return describe(target);
  return conquista.condition ? "Conquista especial: participe para desbloquear." : "Sem descrição";
}

function ProgressBar({ current, target }: { current: number; target: number }) {
  const { colors } = useTheme();
  const ratio = target > 0 ? Math.min(current / target, 1) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: target, now: current }}
      style={{ height: 10, borderRadius: 5, borderWidth: stroke.thin, borderColor: colors.line, backgroundColor: colors.surface2, overflow: "hidden" }}
    >
      <View style={{ width: `${ratio * 100}%`, height: "100%", backgroundColor: colors.lime }} />
    </View>
  );
}

function characterFor(conquista: Conquista, index: number): CharacterName {
  return conquista.condition ? TROFEUS[index % TROFEUS.length] : "pocao1";
}

function groupByRaridade(conquistas: Conquista[]): RaridadeGroup[] {
  const groups = new Map<string, RaridadeGroup>();
  conquistas.forEach((conquista) => {
    const name = conquista.rarity?.name || DEFAULT_RARIDADE_NAME;
    const group = groups.get(name) ?? { name, color: conquista.rarity?.color ?? null, items: [] };
    group.items.push(conquista);
    groups.set(name, group);
  });
  return Array.from(groups.values());
}

function RaridadeDot({ color }: { color: string | null | undefined }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 10,
        height: 10,
        borderRadius: 5,
        borderWidth: stroke.thin,
        borderColor: colors.line,
        backgroundColor: color || colors.muted,
      }}
    />
  );
}

interface ConquistaCardProps {
  conquista: Conquista;
  character: CharacterName;
  motion: CharacterMotion;
  dimmed: boolean;
  onPress: () => void;
}

function ConquistaIcon({ conquista, character, size, motion }: { conquista: Conquista; character: CharacterName; size: number; motion: CharacterMotion }) {
  return conquista.icon ? (
    <Image source={{ uri: conquista.icon }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  ) : (
    <Character name={character} size={size} motion={motion} />
  );
}

function ConquistaCard({ conquista, character, motion, dimmed, onPress }: ConquistaCardProps) {
  const { colors } = useTheme();
  const rarity = conquista.rarity?.name;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[conquista.title, rarity, dimmed ? "bloqueada" : null].filter(Boolean).join(", ")}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => ({ width: TOKEN_SIZE + 8, alignItems: "center", gap: 4, transform: [{ translateY: pressed ? -3 : 0 }] })}
    >
      <AchievementToken tone={raridadeTone(conquista.rarity)} size={TOKEN_SIZE} locked={dimmed}>
        <ConquistaIcon conquista={conquista} character={character} size={TOKEN_SIZE * 0.52} motion={motion} />
      </AchievementToken>
      <MipoText variant="caption" color="text" numberOfLines={2} style={{ textAlign: "center" }}>
        {conquista.title}
      </MipoText>
      {dimmed && conquista.progress ? (
        <MipoText variant="micro">{`${conquista.progress.current} de ${conquista.progress.target}`}</MipoText>
      ) : rarity ? (
        <MipoText variant="micro" style={{ color: colors.muted }}>
          {rarity}
        </MipoText>
      ) : null}
    </Pressable>
  );
}

export default function AchievementsHighlights({ userId, isOwnProfile = false, triggerOpenAll }: Props) {
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [showAllModal, setShowAllModal] = useState(false);
  const [selectedAch, setSelectedAch] = useState<Conquista | null>(null);

  useEffect(() => {
    if (triggerOpenAll) {
      setShowAllModal(true);
    }
  }, [triggerOpenAll]);

  const { data: achievements = [], isLoading } = useQuery<Conquista[]>({
    queryKey: ["achievements", userId],
    queryFn: async () => (await api.get(isOwnProfile ? "/achievements/me" : `/achievements?userId=${userId}`)).data,
  });

  const setHighlightsMutation = useMutation({
    mutationFn: (achievementIds: string[]) => api.post("/achievements/highlights", { achievementIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["achievements", userId] });
      setSelectedAch(null);
    },
    onError: (error) => showAlert("O destaque não mudou", errorMessage(error, "Você pode destacar até 3 conquistas.")),
  });

  const obtainedAch = achievements.filter((a) => a.isObtained);
  const highlightedAch = obtainedAch.filter((a) => a.isHighlighted);
  const displayHighlights = highlightedAch.length > 0 ? highlightedAch : obtainedAch.slice(0, 3);
  const groupedAchievements = groupByRaridade(achievements);
  const characterIndex = new Map(achievements.map((a, index) => [a.id, index]));
  const characterOf = (conquista: Conquista) => characterFor(conquista, characterIndex.get(conquista.id) ?? 0);

  const handleToggleHighlight = (achId: string) => {
    const currentHighlights = highlightedAch.map((a) => a.id);
    let newHighlights: string[];

    if (currentHighlights.includes(achId)) {
      newHighlights = currentHighlights.filter((id) => id !== achId);
    } else {
      if (currentHighlights.length >= 3) {
        showAlert("Limite atingido", "Você só pode destacar 3 conquistas.");
        return;
      }
      newHighlights = [...currentHighlights, achId];
    }
    setHighlightsMutation.mutate(newHighlights);
  };

  if (isLoading) {
    return (
      <View>
        <SectionHeader title="Conquistas" />
        <View style={{ flexDirection: "row", gap: 10 }}>
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} height={TOKEN_SIZE} style={{ width: TOKEN_SIZE, borderRadius: TOKEN_SIZE / 2 }} />
          ))}
        </View>
      </View>
    );
  }

  const isSelectedHighlighted = selectedAch ? highlightedAch.some((a) => a.id === selectedAch.id) : false;
  const selectedTone = raridadeTone(selectedAch?.rarity);
  const selectedDescription = selectedAch ? describeConquista(selectedAch) : "";

  return (
    <View>
      <SectionHeader
        title="Conquistas"
        action={achievements.length > 0 ? { label: "Ver todas", accessibilityLabel: "Ver todas as conquistas", onPress: () => setShowAllModal(true) } : undefined}
      />

      {displayHighlights.length === 0 ? (
        <MipoText variant="caption">Nenhuma conquista desbloqueada ainda.</MipoText>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -SCREEN_PADDING }}
          contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING, paddingBottom: 6, gap: 12 }}
        >
          {displayHighlights.map((ach, index) => (
            <ConquistaCard
              key={ach.id}
              conquista={ach}
              character={characterOf(ach)}
              motion={index === 0 ? "wiggle" : "none"}
              dimmed={!ach.isObtained}
              onPress={() => setSelectedAch(ach)}
            />
          ))}
        </ScrollView>
      )}

      <BottomSheet visible={selectedAch !== null} onClose={() => setSelectedAch(null)}>
        {selectedAch ? (
          <View style={{ alignItems: "center", gap: 8 }}>
            <View style={{ position: "absolute", top: 0, right: 0 }}>
              <IconButton icon={X} size={34} accessibilityLabel="Fechar" onPress={() => setSelectedAch(null)} />
            </View>
            <AchievementToken tone={selectedTone} size={148} locked={!selectedAch.isObtained} spinLabel={`Girar a ficha ${selectedAch.title}`}>
              <ConquistaIcon conquista={selectedAch} character={characterOf(selectedAch)} size={78} motion="none" />
            </AchievementToken>

            <MipoText variant="screenTitle" style={{ fontSize: 22, textAlign: "center", marginTop: 6 }}>
              {selectedAch.title}
            </MipoText>

            {selectedAch.rarity ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <RaridadeDot color={selectedAch.rarity.color} />
                <Chip label={selectedAch.rarity.name} tone={selectedTone} />
              </View>
            ) : null}

            <MipoText variant="body" color="muted" style={{ textAlign: "center" }}>
              {selectedDescription}
            </MipoText>

            {!selectedAch.isObtained && selectedAch.progress ? (
              <View style={{ alignSelf: "stretch", gap: 6 }}>
                <MipoText variant="caption" style={{ textAlign: "center" }}>
                  {`Progresso: ${selectedAch.progress.current} de ${selectedAch.progress.target}`}
                </MipoText>
                <ProgressBar current={selectedAch.progress.current} target={selectedAch.progress.target} />
              </View>
            ) : null}

            <Card flat style={{ alignSelf: "stretch" }} contentStyle={{ alignItems: "center", backgroundColor: colors.surface2 }}>
              <MipoText variant="caption">
                <MipoText variant="bodyBold">{`${Number(selectedAch.obtainedPercentage || 0).toFixed(1)}%`}</MipoText>
                {" dos jogadores têm essa conquista"}
              </MipoText>
            </Card>

            {isOwnProfile && selectedAch.isObtained ? (
              <Button
                label={isSelectedHighlighted ? "Remover dos destaques" : "Destacar no perfil"}
                icon={Star}
                variant="red"
                block
                loading={setHighlightsMutation.isPending}
                onPress={() => handleToggleHighlight(selectedAch.id)}
                style={{ marginTop: 4 }}
              />
            ) : null}

            {!selectedAch.isObtained ? <Chip label="Conquista bloqueada" tone="dark" icon={Lock} style={{ alignSelf: "center", marginTop: 4 }} /> : null}
          </View>
        ) : null}
      </BottomSheet>

      <Modal visible={showAllModal} animationType="slide" onRequestClose={() => setShowAllModal(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
            <IconButton icon={X} accessibilityLabel="Fechar" onPress={() => setShowAllModal(false)} />
            <MipoText variant="screenTitle" accessibilityRole="header" style={{ flex: 1, fontSize: 22 }}>
              Todas as conquistas
            </MipoText>
            <Chip label={`${obtainedAch.length}/${achievements.length}`} tone="yellow" />
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
            {groupedAchievements.map((group) => (
              <View key={group.name} style={{ marginTop: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <RaridadeDot color={group.color} />
                  <MipoText variant="section" accessibilityRole="header">
                    {group.name}
                  </MipoText>
                </View>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                  {group.items.map((ach) => (
                    <ConquistaCard
                      key={ach.id}
                      conquista={ach}
                      character={characterOf(ach)}
                      motion="none"
                      dimmed={!ach.isObtained}
                      onPress={() => {
                        setShowAllModal(false);
                        setSelectedAch(ach);
                      }}
                    />
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
