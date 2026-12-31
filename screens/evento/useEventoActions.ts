import { useCallback, useState } from "react";

import { api } from "../../services/api";
import { errorMessage } from "../../services/errors";
import { EventoDetail } from "../../types";
import { showAlert } from "../../components/ui";

interface EventoActionCallbacks {
  onChanged: () => void;
  onCheckedIn: () => void;
}

export function useEventoActions(evento: EventoDetail | null, { onChanged, onCheckedIn }: EventoActionCallbacks) {
  const [toggling, setToggling] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);

  const toggleParticipation = useCallback(async () => {
    if (!evento) return;
    setToggling(true);
    try {
      await api.post(`/events/${evento.id}/toggle`);
      onChanged();
    } catch (error) {
      showAlert("Sua presença não mudou", errorMessage(error));
    } finally {
      setToggling(false);
    }
  }, [evento, onChanged]);

  const checkIn = useCallback(async () => {
    if (!evento) return;
    setCheckingIn(true);
    try {
      await api.post(`/events/${evento.id}/checkin`);
      onCheckedIn();
      onChanged();
    } catch (error) {
      showAlert("O check-in não foi feito", errorMessage(error));
    } finally {
      setCheckingIn(false);
    }
  }, [evento, onChanged, onCheckedIn]);

  return { toggleParticipation, checkIn, toggling, checkingIn };
}
