import { formatMoment, formatPeriod } from "./format";
import type { Stop } from "./trips";

export type StopPlace = { id: string; name: string; date: string | null; details: string; notes: string | null };
export type StopPlaceGroup = { kind: "activity" | "accommodation"; icon: string; items: StopPlace[] };

export function listStopPlaces(stop: Stop): StopPlaceGroup[] {
  return [
    {
      kind: "activity",
      icon: "ticket",
      items: stop.activities.map(({ id, title, startsAt, location, bookingReference, description }) => ({
        id,
        name: title,
        date: startsAt && formatMoment(startsAt),
        details: joinDetails(location, bookingReference),
        notes: description,
      })),
    },
    {
      kind: "accommodation",
      icon: "bed",
      items: stop.accommodations.map(({ id, name, checkInAt, checkOutAt, address, bookingReference }) => ({
        id,
        name,
        date: formatPeriod(checkInAt, checkOutAt),
        details: joinDetails(address, bookingReference),
        notes: null,
      })),
    },
  ];
}

function joinDetails(place: string | null, bookingReference: string | null): string {
  return [place, bookingReference && `Réservation ${bookingReference}`].filter(Boolean).join(", ");
}
