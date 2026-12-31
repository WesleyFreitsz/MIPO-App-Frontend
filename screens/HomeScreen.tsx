import React, { useCallback, useEffect, useRef, useState } from "react";
import { RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { GameTable, TablePerson, wallColors, wallTextColor } from "../components/scene/GameTable";
import { moodAt } from "../components/scene/tableArt";
import {
  Button,
  Celebration,
  Character,
  EmptyState,
  ErrorState,
  GameTile,
  Hero,
  LoadingState,
  MipoText,
  SCREEN_PADDING,
  Screen,
  SectionHeader,
  useHeroBleed,
} from "../components/ui";
import { StaggerIn } from "../motion/StaggerIn";
import { durations } from "../motion/tokens";
import { useTheme } from "../theme/ThemeProvider";
import { AccentName, fontFamily, radius, stroke } from "../theme/tokens";
import { EventoDetail } from "../types";
import { EventoCard } from "./evento/EventoCard";
import { EventoDetailSheet } from "./evento/EventoDetailSheet";
import { eventoParticipation, upcomingApprovedEventos } from "./evento/eventoState";
import { categoriesText } from "./jogo/jogoFormat";
import { useEventoActions } from "./evento/useEventoActions";
import { MonthlyPeriod } from "./jogo/monthlyGameTypes";
import { StorePresence, displayName } from "./loja/storeTypes";
import { useStorePresence } from "./loja/useStorePresence";
import { HomeHighlightsCarousel } from "./components/HomeHighlightsCarousel";

interface FeaturedGame {
  id: string;
  name: string;
  category?: string | string[] | null;
  imageUrl?: string | null;
}

const NO_MONTHLY_GAMES: MonthlyPeriod["games"] = [];
const tileTones: AccentName[] = ["teal", "lime", "lilac", "yellow", "orange", "pink"];
const tileTilts = [-2, 1.5, -1];

function firstName(name: string | undefined): string {
  return name?.trim().split(/\s+/)[0] ?? "";
}

const greetings = { morning: "Bom dia", afternoon: "Boa tarde", night: "Boa noite" } as const;

function peopleAtTable(presence: StorePresence | undefined, me: { id: string; name: string } | null): TablePerson[] {
  const others = (presence?.users ?? []).filter((person) => person.id !== me?.id).map((person) => ({ id: person.id, name: displayName(person) }));
  return me && presence?.me.checkedIn ? [{ id: me.id, name: "Você" }, ...others] : others;
}

function presenceText(count: number): string {
  if (count === 0) return "A mesa está livre agora.";
  return count === 1 ? "1 pessoa na Mipo agora." : `${count} pessoas na Mipo agora.`;
}

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { user } = useAuth();
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const bleed = useHeroBleed();
  const { data: presence } = useStorePresence();
  const mood = moodAt(new Date().getHours());
  const heroText = wallTextColor(scheme, mood);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [celebratedTitle, setCelebratedTitle] = useState<string | null>(null);
  const celebrationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
  }, []);

  const eventsQuery = useQuery<EventoDetail[]>({
    queryKey: ["events"],
    queryFn: async () => (await api.get<EventoDetail[]>("/events")).data,
  });
  const featuredGamesQuery = useQuery<FeaturedGame[]>({
    queryKey: ["games", "featured"],
    queryFn: async () => (await api.get<FeaturedGame[]>("/games", { params: { isFeatured: true } })).data,
  });
  const monthlyGamesQuery = useQuery<MonthlyPeriod>({
    queryKey: ["monthlyGames", "current"],
    queryFn: async () => (await api.get<MonthlyPeriod>("/monthly-games")).data,
  });

  const refetchEvents = eventsQuery.refetch;
  useFocusEffect(
    useCallback(() => {
      refetchEvents();
    }, [refetchEvents]),
  );

  const eventos = eventsQuery.data ?? [];
  const nextEventos = upcomingApprovedEventos(eventos, new Date(), 3);
  const featuredGames = featuredGamesQuery.data ?? [];
  const monthlyGames = monthlyGamesQuery.data?.games ?? NO_MONTHLY_GAMES;
  const loading = eventsQuery.isLoading || featuredGamesQuery.isLoading;
  const failed = eventsQuery.isError || featuredGamesQuery.isError;
  const refreshing = eventsQuery.isRefetching || featuredGamesQuery.isRefetching || monthlyGamesQuery.isRefetching;
  const refreshAll = () => {
    eventsQuery.refetch();
    featuredGamesQuery.refetch();
    monthlyGamesQuery.refetch();
  };

  const selectedEvento = eventos.find((evento) => evento.id === selectedId) ?? null;
  const participation = eventoParticipation(selectedEvento, user?.id);

  const { toggleParticipation, checkIn, toggling, checkingIn } = useEventoActions(selectedEvento, {
    onChanged: () => {
      eventsQuery.refetch();
    },
    onCheckedIn: () => {
      const title = selectedEvento?.title ?? "";
      setSelectedId(null);
      celebrationTimer.current = setTimeout(() => setCelebratedTitle(title), durations.modalSwap);
    },
  });

  const openChat = () => {
    if (!selectedEvento) return;
    setSelectedId(null);
    navigation.navigate("ChatDetail", {
      chatId: selectedEvento.chatId,
      name: selectedEvento.title,
      type: "EVENT",
      avatar: selectedEvento.bannerUrl,
      targetId: selectedEvento.id,
    });
  };

  const [destaque, ...outrosEventos] = nextEventos;

  return (
    <>
      <Screen
        scroll
        withTabBar
        safeTop={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={colors.pink} />}
      >
        <Hero color={wallColors[scheme][mood]} paddingTop={insets.top + 8} style={{ paddingBottom: 0 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <MipoText
              style={{
                fontFamily: fontFamily.display,
                fontSize: 34,
                lineHeight: 40,
                letterSpacing: -1,
                color: heroText === colors.text && scheme === "light" ? colors.red : colors.tabText,
                textShadowColor: colors.line,
                textShadowOffset: { width: 2, height: 2 },
                textShadowRadius: 0.1,
              }}
            >
              mipo
            </MipoText>
            <View
              accessible
              accessibilityLabel={`${user?.coins ?? 0} moedas`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingLeft: 4,
                paddingRight: 10,
                paddingVertical: 2,
                borderRadius: radius.chip,
                borderWidth: stroke.thin,
                borderColor: colors.tab,
                backgroundColor: colors.tab,
              }}
            >
              <Character name="moeda2" size={26} motion="none" />
              <MipoText variant="cardTitle" style={{ color: colors.tabText }}>
                {String(user?.coins ?? 0)}
              </MipoText>
            </View>
          </View>
          <MipoText variant="screenTitle" accessibilityRole="header" style={{ marginTop: 6, color: heroText }}>
            {`${greetings[mood]}, ${firstName(user?.name)}. Bora jogar?`}
          </MipoText>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, marginBottom: 10, minHeight: 40 }}>
            <MipoText variant="bodyBold" accessibilityLiveRegion="polite" style={{ flex: 1, color: heroText }}>
              {presence ? presenceText(presence.count) : ""}
            </MipoText>
            {presence ? (
              <Button
                label={presence.count === 0 ? "Chamar gente" : "Ver quem está"}
                variant="ghost"
                size="sm"
                onPress={() => (presence.count === 0 ? navigation.navigate("PlayCalls") : navigation.navigate("Na loja"))}
                style={{ marginRight: 4 }}
              />
            ) : null}
          </View>
          <GameTable
            mood={mood}
            people={peopleAtTable(presence, user)}
            meId={user?.id}
            scale={width >= 700 ? 1.35 : 1}
            bleed={bleed}
            style={{ marginHorizontal: -SCREEN_PADDING, borderBottomLeftRadius: bleed ? 0 : radius.sheet - stroke.thick, borderBottomRightRadius: bleed ? 0 : radius.sheet - stroke.thick }}
          />
        </Hero>

        <HomeHighlightsCarousel nextEvento={nextEventos[0]} monthlyGames={monthlyGames} />

        {loading ? (
          <LoadingState skeletons={2} />
        ) : failed && nextEventos.length === 0 && featuredGames.length === 0 ? (
          <ErrorState onRetry={refreshAll} />
        ) : (
          <>
            {destaque ? (
              <StaggerIn index={0} style={{ marginTop: 16 }}>
                <EventoCard evento={destaque} variant="destaque" onPress={() => setSelectedId(destaque.id)} />
              </StaggerIn>
            ) : (
              <EmptyState character="dado3" title="Nenhum evento por enquanto" message="Fica de olho, sempre tem jogatina vindo." />
            )}

            <StaggerIn index={1}>
              <SectionHeader
                title="Jogos em destaque"
                action={{ label: "Ver todos", accessibilityLabel: "Ver todos os jogos", onPress: () => navigation.navigate("GamesList") }}
              />
              {featuredGames.length === 0 ? (
                <MipoText variant="caption">Nenhum jogo em destaque no momento.</MipoText>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginHorizontal: -SCREEN_PADDING }}
                  contentContainerStyle={{ gap: 14, paddingVertical: 8, paddingHorizontal: SCREEN_PADDING }}
                >
                  {featuredGames.map((game, index) => (
                    <GameTile
                      key={game.id}
                      name={game.name}
                      meta={categoriesText(game.category) || undefined}
                      imageUrl={game.imageUrl}
                      tone={tileTones[index % tileTones.length]}
                      tilt={tileTilts[index % tileTilts.length]}
                      width={112}
                      height={132}
                      onPress={() => navigation.navigate("GameDetail", { gameId: game.id })}
                    />
                  ))}
                </ScrollView>
              )}
            </StaggerIn>

            <StaggerIn index={2}>
              <SectionHeader
                title="Próximos eventos"
                action={{ label: "Ver todos", accessibilityLabel: "Ver todos os eventos", onPress: () => navigation.navigate("EventsList") }}
              />
              <View style={{ gap: 12 }}>
                {outrosEventos.length === 0 ? <MipoText variant="caption">Nenhum outro evento marcado por enquanto.</MipoText> : null}
                {outrosEventos.map((evento) => (
                  <EventoCard key={evento.id} evento={evento} variant="lista" onPress={() => setSelectedId(evento.id)} />
                ))}
              </View>
            </StaggerIn>
          </>
        )}
      </Screen>

      <EventoDetailSheet
        evento={selectedEvento}
        visible={selectedEvento !== null}
        onClose={() => setSelectedId(null)}
        onToggleParticipation={toggleParticipation}
        onCheckIn={checkIn}
        onOpenChat={openChat}
        isConfirmed={participation.isConfirmed}
        canCheckIn={participation.canCheckIn}
        toggling={toggling}
        checkingIn={checkingIn}
      />

      <Celebration
        visible={celebratedTitle !== null}
        title="Check-in feito!"
        message={`Boa ${celebratedTitle ?? ""}, ${firstName(user?.name)}.`}
        reward="Você ganhou pontos de participação"
        character="dado1"
        onClose={() => setCelebratedTitle(null)}
      />
    </>
  );
}
