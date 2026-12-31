import React, { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { Search } from "lucide-react-native";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import {
  Avatar,
  Button,
  Card,
  Character,
  Checkbox,
  Chip,
  EmptyState,
  ErrorState,
  FieldLabel,
  Input,
  LoadingState,
  MipoText,
  SegmentedControl,
  showAlert,
} from "../../components/ui";
import { haptic } from "../../motion/haptics";
import { useTheme } from "../../theme/ThemeProvider";
import { stroke } from "../../theme/tokens";
import { AwardAction, AwardUser, awardUserLabel, changeAchievement, describeOutcome } from "./awardAchievement";

const USERS_KEY = "admin-users-list";
const PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 300;

const ACTION_OPTIONS: { value: AwardAction; label: string }[] = [
  { value: "conceder", label: "Conceder" },
  { value: "retirar", label: "Retirar" },
];

interface AwardAchievementTabProps {
  achievements: { id: string; title: string; icon: string }[];
}

export function AwardAchievementTab({ achievements }: AwardAchievementTabProps) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [achievementId, setAchievementId] = useState<string | null>(null);
  const [action, setAction] = useState<AwardAction>("conceder");
  const [selected, setSelected] = useState<AwardUser[]>([]);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim().replace(/^@/, "")), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const usersQuery = useInfiniteQuery({
    queryKey: [USERS_KEY, term],
    enabled: achievementId !== null,
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<AwardUser[]> =>
      (await api.get<{ data?: AwardUser[] }>("/users/admin/list", { params: { skip: pageParam, take: PAGE_SIZE, search: term || undefined } })).data.data ?? [],
    getNextPageParam: (lastPage, pages) => (lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined),
  });

  const users = (usersQuery.data?.pages.flat() ?? []).filter((user) => {
    const hasAchievement = Boolean(user.achievements?.some((owned) => owned.achievement?.id === achievementId));
    return action === "retirar" ? hasAchievement : !hasAchievement;
  });

  const award = useMutation({
    meta: { errorMessage: "Nenhuma conquista foi alterada." },
    mutationFn: (request: { action: AwardAction; achievementId: string; users: AwardUser[] }) =>
      changeAchievement(request.action, request.achievementId, request.users),
    onSuccess: (outcome, request) => {
      const { title, message } = describeOutcome(request.action, outcome);
      setSelected(outcome.failed);
      queryClient.invalidateQueries({ queryKey: [USERS_KEY] });
      showAlert(title, message, outcome.failed.length > 0 ? [{ text: "Entendi" }] : undefined, outcome.failed.length > 0 ? "error" : "success");
    },
  });

  const isSelected = (id: string) => selected.some((user) => user.id === id);
  const toggle = (user: AwardUser) => {
    haptic.select();
    setSelected((current) => (isSelected(user.id) ? current.filter((item) => item.id !== user.id) : [...current, user]));
  };

  if (achievements.length === 0) {
    return <EmptyState character="trofeu4" title="Nenhuma conquista ainda" message="Crie a primeira na aba Conquistas." />;
  }

  return (
    <View>
      <FieldLabel>Qual conquista?</FieldLabel>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -14 }}
        contentContainerStyle={{ gap: 12, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 10 }}
      >
        {achievements.map((item) => {
          const active = achievementId === item.id;
          return (
            <Card
              key={item.id}
              tone={active ? "yellow" : "neutral"}
              accessibilityLabel={active ? `${item.title}, escolhida` : item.title}
              style={{ width: 108 }}
              contentStyle={{ alignItems: "center", gap: 6, height: 108, justifyContent: "center" }}
              onPress={() => {
                setAchievementId(item.id);
                setSelected([]);
              }}
            >
              {item.icon ? <Image source={{ uri: item.icon }} style={{ width: 40, height: 40, borderRadius: 20 }} /> : <Character name="trofeu4" size={44} motion="none" />}
              <MipoText variant="micro" color={active ? "onColor" : "text"} numberOfLines={2} style={{ textAlign: "center" }}>
                {item.title}
              </MipoText>
            </Card>
          );
        })}
      </ScrollView>

      {achievementId ? (
        <>
          <SegmentedControl
            options={ACTION_OPTIONS}
            value={action}
            onChange={(next) => {
              setAction(next);
              setSelected([]);
            }}
          />
          <FieldLabel>{action === "retirar" ? "De quem? Só aparece quem já tem." : "Para quem? Só aparece quem ainda não tem."}</FieldLabel>
          <Input icon={Search} placeholder="Buscar por nome ou apelido" value={search} onChangeText={setSearch} autoCapitalize="none" accessibilityLabel="Buscar jogador" />

          {selected.length > 0 ? (
            <View style={{ gap: 10, marginTop: 12 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {selected.map((user) => (
                  <Chip key={user.id} label={awardUserLabel(user)} tone="teal" selected onPress={() => toggle(user)} />
                ))}
              </View>
              <Button
                label={`${action === "conceder" ? "Conceder a" : "Retirar de"} ${selected.length}`}
                variant={action === "retirar" ? "red" : "teal"}
                block
                loading={award.isPending}
                onPress={() => award.mutate({ action, achievementId, users: selected })}
              />
            </View>
          ) : null}

          {usersQuery.isLoading ? (
            <LoadingState skeletons={2} />
          ) : usersQuery.isError ? (
            <ErrorState onRetry={() => usersQuery.refetch()} />
          ) : users.length === 0 ? (
            <EmptyState character="peao6" title="Ninguém encontrado" message={usersQuery.hasNextPage ? "Há mais jogadores para procurar." : "Tente outro nome."} />
          ) : (
            <View style={{ gap: 8, marginTop: 14 }}>
              {users.map((user) => (
                <Pressable
                  key={user.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected(user.id) }}
                  accessibilityLabel={user.name || awardUserLabel(user)}
                  onPress={() => toggle(user)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    padding: 10,
                    borderRadius: 16,
                    borderWidth: stroke.regular,
                    borderColor: colors.line,
                    backgroundColor: isSelected(user.id) ? colors.surface2 : colors.surface,
                  }}
                >
                  <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                    <Checkbox checked={isSelected(user.id)} onChange={() => undefined} accessibilityLabel="" />
                  </View>
                  <Avatar id={user.id} name={user.name || awardUserLabel(user)} uri={user.avatarUrl} />
                  <View style={{ flex: 1 }}>
                    <MipoText variant="cardTitle" numberOfLines={1}>
                      {user.name}
                    </MipoText>
                    {user.nickname ? (
                      <MipoText variant="caption" numberOfLines={1}>
                        {`@${user.nickname}`}
                      </MipoText>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </View>
          )}
          {usersQuery.hasNextPage ? (
            <Button
              label="Carregar mais jogadores"
              variant="ghost"
              block
              loading={usersQuery.isFetchingNextPage}
              onPress={() => usersQuery.fetchNextPage()}
              style={{ marginTop: 14 }}
            />
          ) : null}
        </>
      ) : null}
    </View>
  );
}
