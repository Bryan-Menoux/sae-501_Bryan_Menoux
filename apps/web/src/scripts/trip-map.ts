import L from "leaflet";
import type { MapPoint } from "../lib/trips";
import { createMap } from "./place-picker";

const maxZoom = 12;

export function initTripMap(): L.Map | undefined {
  const element = document.querySelector<HTMLElement>("[data-trip-map]");
  if (!element) {
    return undefined;
  }
  const points: MapPoint[] = JSON.parse(element.dataset.points ?? "[]");
  const map = createMap(element);
  const stops = points.filter((point) => point.kind === "stop");
  const firstRank = Number(element.dataset.firstRank ?? 1);
  stops.forEach((point, index) => addStopPin(map, point, firstRank + index));
  points
    .filter((point) => point.kind !== "stop")
    .forEach((point) => {
      L.circleMarker([point.latitude, point.longitude], { radius: 6, className: "map-pin" }).bindPopup(toLabel(point.name)).addTo(map);
    });
  if (stops.length > 1) {
    L.polyline(stops.map(toPosition), { className: "map-route" }).addTo(map);
  }
  if (points.length > 0) {
    map.fitBounds(L.latLngBounds(points.map(toPosition)), { padding: [48, 48], maxZoom });
  }
  return map;
}

function addStopPin(map: L.Map, point: MapPoint, rank: number): void {
  const icon = L.divIcon({ className: "", html: `<span class="map-number size-8">${rank}</span>`, iconSize: [32, 32] });
  L.marker(toPosition(point), { icon, title: point.name }).bindPopup(toLabel(point.name)).addTo(map);
}

function toPosition(point: MapPoint): L.LatLngTuple {
  return [point.latitude, point.longitude];
}

function toLabel(text: string): HTMLElement {
  const label = document.createElement("strong");
  label.textContent = text;
  return label;
}
