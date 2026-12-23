import L from "leaflet";
import type { MapPoint } from "../lib/trips";
import { createMap, createPlacePin } from "./place-picker";

const overviewMaxZoom = 12;
const stopZoom = 11;
const placeZoom = 15;
const stopPinOffset = 1000;
const worldBounds = L.latLngBounds([-85, -540], [85, 540]);
const tileSize = 256;
const popupOffset = L.point(0, -12);
const flightSeconds = 0.8;
const focusedClass = "map-focused";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

type Pin = { layer: L.Marker | L.CircleMarker; position: L.LatLngTuple; zoom: number };

export function initTripMap(): L.Map | undefined {
  const element = document.querySelector<HTMLElement>("[data-trip-map]");
  if (!element) {
    return undefined;
  }
  const points: MapPoint[] = JSON.parse(element.dataset.points ?? "[]");
  return new TripMap(createMap(element), points, Number(element.dataset.firstRank ?? 1)).map;
}

class TripMap {
  private readonly pins = new Map<string, Pin>();
  private readonly bounds: L.LatLngBounds;
  private focusedId: string | undefined;
  private readonly targets = document.querySelectorAll<HTMLButtonElement>("button[data-map-focus]");
  private readonly overviewButton = createOverviewButton();

  constructor(
    readonly map: L.Map,
    points: MapPoint[],
    firstRank: number,
  ) {
    const stops = points.filter((point) => point.kind === "stop");
    this.bounds = L.latLngBounds(points.map(toPosition));
    points.forEach((point) => this.addPin(point, firstRank + stops.indexOf(point)));
    if (stops.length > 1) {
      L.polyline(stops.map(toPosition), { className: "map-route" }).addTo(map);
    }
    hideWorldEdges(map);
    if (points.length > 0) {
      map.fitBounds(this.bounds, { padding: [48, 48], maxZoom: overviewMaxZoom });
    }
    this.followClicks();
    this.showLinkedPlace();
  }

  private showLinkedPlace(): void {
    const id = window.location.hash.slice(1);
    if (this.findPin(id)) {
      this.focus(id, false);
    }
  }

  private followClicks(): void {
    this.targets.forEach((target) =>
      target.addEventListener("click", () => {
        this.map.getContainer().scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth" });
        this.focus(target.dataset.mapFocus === this.focusedId ? undefined : target.dataset.mapFocus);
      }),
    );
    this.overviewButton.addEventListener("click", () => this.focus(undefined));
    const control = new L.Control({ position: "topright" });
    control.onAdd = () => this.overviewButton;
    control.addTo(this.map);
    L.DomEvent.disableClickPropagation(this.overviewButton);
  }

  private addPin(point: MapPoint, rank: number): void {
    const position = toPosition(point);
    const layer = point.kind === "stop" ? createStopPin(position, point.name, rank) : createPlacePin(position, point.kind, point.name);
    const { href } = point;
    if (href) {
      layer.on("click", () => window.location.assign(href));
    } else {
      layer.bindPopup(toLabel(point.name), { offset: popupOffset });
    }
    layer.addTo(this.map);
    this.pins.set(point.id, { layer, position, zoom: point.kind === "stop" ? stopZoom : placeZoom });
  }

  private focus(id: string | undefined, isAnimated = !reducedMotion.matches): void {
    this.findPin(this.focusedId)?.layer.getElement()?.classList.remove(focusedClass);
    this.map.closePopup();
    this.focusedId = id;
    this.overviewButton.hidden = id === undefined;
    this.targets.forEach((target) => target.setAttribute("aria-pressed", String(target.dataset.mapFocus === id)));
    const animation = { animate: isAnimated, duration: flightSeconds };
    const pin = this.findPin(id);
    if (!pin) {
      this.map.flyToBounds(this.bounds, { ...animation, padding: [48, 48], maxZoom: overviewMaxZoom });
      return;
    }
    this.map.flyTo(pin.position, pin.zoom, animation);
    pin.layer.getElement()?.classList.add(focusedClass);
    pin.layer.openPopup();
  }

  private findPin(id: string | undefined): Pin | undefined {
    return id === undefined ? undefined : this.pins.get(id);
  }
}

function hideWorldEdges(map: L.Map): void {
  map.setMinZoom(Math.max(0, Math.ceil(Math.log2(map.getSize().y / tileSize))));
  map.setMaxBounds(worldBounds);
}

function createOverviewButton(): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn-outline btn-small bg-card";
  button.textContent = "Tout voir";
  button.hidden = true;
  return button;
}

function createStopPin(position: L.LatLngTuple, name: string, rank: number): L.Marker {
  const icon = L.divIcon({ className: "", html: `<span class="map-number size-8">${rank}</span>`, iconSize: [32, 32] });
  return L.marker(position, { icon, title: name, zIndexOffset: stopPinOffset });
}

function toPosition(point: MapPoint): L.LatLngTuple {
  return [point.latitude, point.longitude];
}

function toLabel(text: string): HTMLElement {
  const label = document.createElement("strong");
  label.textContent = text;
  return label;
}
