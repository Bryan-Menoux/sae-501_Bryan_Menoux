import L from "leaflet";
import "leaflet/dist/leaflet.css";
import bedIcon from "../assets/svg/bed.svg?raw";
import ticketIcon from "../assets/svg/ticket.svg?raw";
import type { MapPoint } from "../lib/trips";

const searchUrl = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=fr&q=";
const suggestUrl = "https://photon.komoot.io/api/?limit=12&lang=fr&q=";
const reverseUrl = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=fr";
const tileUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const attribution = "© OpenStreetMap";
const defaultCenter: L.LatLngTuple = [46.6, 2.4];
const nearbyZoom = 13;
const badgeSize = 28;
const badgeIcons = { activity: ticketIcon, accommodation: bedIcon };
const coordinateDigits = 6;
const typingDelay = 300;
const minimumQueryLength = 3;
const maximumSuggestions = 6;
const prominentPlaces = new Set(["city", "town", "country"]);
const searchHint = "Saisissez une ville ou une adresse.";
const retryMessage = "Suggestions indisponibles. Appuyez sur Entrée pour chercher.";
const unavailableMessage = "La recherche est indisponible. Placez le point sur la carte.";

type Place = { name: string; detail: string; latitude: number; longitude: number };
type PlaceFinder = (text: string, signal: AbortSignal) => Promise<Place[]>;
type SearchResult = { display_name: string; lat: string; lon: string };
type Suggestion = {
  geometry: { coordinates: [number, number] };
  properties: Partial<Record<"name" | "housenumber" | "street" | "postcode" | "city" | "state" | "country" | "osm_value", string>>;
};

async function fetchPlaces<T>(url: string, text: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url + encodeURIComponent(text), { signal });
  if (!response.ok) {
    throw new Error(`Recherche de lieu refusée : ${response.status}`);
  }
  return response.json();
}

async function suggestPlaces(text: string, signal: AbortSignal): Promise<Place[]> {
  const { features } = await fetchPlaces<{ features: Suggestion[] }>(suggestUrl, text, signal);
  const isProminent = ({ properties }: Suggestion) => prominentPlaces.has(properties.osm_value ?? "");
  const places = [...features.filter(isProminent), ...features.filter((feature) => !isProminent(feature))].map(toPlace);
  const isFirst = (place: Place, index: number) =>
    places.findIndex(({ name, detail }) => name === place.name && detail === place.detail) === index;
  return places.filter((place, index) => place.name !== "" && isFirst(place, index)).slice(0, maximumSuggestions);
}

function toPlace({ geometry, properties }: Suggestion): Place {
  const { housenumber, street, postcode, city, state, country } = properties;
  const locality = [postcode, city].filter(Boolean).join(" ");
  const address = [[housenumber, street].filter(Boolean).join(" "), locality].filter(Boolean).join(", ");
  const name = properties.name ?? address;
  const [longitude, latitude] = geometry.coordinates;
  return { name, detail: [name.includes(city ?? "") ? "" : city, state, country].filter(Boolean).join(", "), latitude, longitude };
}

async function searchPlaces(text: string, signal: AbortSignal): Promise<Place[]> {
  const results = await fetchPlaces<SearchResult[]>(searchUrl, text, signal);
  return results.map(({ display_name, lat, lon }) => {
    const [name = display_name, ...detail] = display_name.split(", ");
    return { name, detail: detail.join(", "), latitude: Number(lat), longitude: Number(lon) };
  });
}

export function createMap(element: HTMLElement): L.Map {
  const map = L.map(element).setView(defaultCenter, 5);
  L.tileLayer(tileUrl, { attribution, maxZoom: 19, updateWhenZooming: false }).addTo(map);
  return map;
}

export function createPlacePin(position: L.LatLngTuple, kind: MapPoint["kind"], title = ""): L.Marker | L.CircleMarker {
  if (kind === "stop") {
    return L.circleMarker(position, { radius: 10, className: "map-pin" });
  }
  const html = `<span class="map-badge" data-kind="${kind}">${badgeIcons[kind]}</span>`;
  return L.marker(position, { title, icon: L.divIcon({ className: "", html, iconSize: [badgeSize, badgeSize] }) });
}

export function initPlacePickers(pageMap?: L.Map): void {
  document.querySelectorAll<HTMLElement>("[data-place]").forEach((field) => new PlacePicker(field, pageMap));
}

class PlacePicker {
  private map: L.Map | undefined;
  private marker: L.Marker | L.CircleMarker | undefined;
  private places: Place[] = [];
  private activeIndex = -1;
  private timer: number | undefined;
  private request: AbortController | undefined;

  constructor(
    private readonly field: HTMLElement,
    pageMap?: L.Map,
  ) {
    if (pageMap) {
      this.useMap(pageMap);
      this.followPageMap(pageMap);
    } else {
      this.find("[data-place-map-toggle]").addEventListener("click", () => this.toggleMap());
    }
    this.query.addEventListener("input", () => this.handleInput());
    this.query.addEventListener("keydown", (event) => this.handleKey(event));
    this.query.addEventListener("focus", () => this.scheduleSuggestions());
    this.query.addEventListener("blur", () => this.closeSuggestions());
    this.list.addEventListener("mousedown", (event) => event.preventDefault());
  }

  private followPageMap(map: L.Map): void {
    const toggle = this.find("[data-place-map-toggle]");
    toggle.classList.add("lg:hidden");
    toggle.addEventListener("click", () => map.getContainer().scrollIntoView({ block: "center" }));
    map.on("click", () => this.field.scrollIntoView({ block: "center" }));
  }

  private find<T extends Element = HTMLElement>(selector: string): T {
    const element = this.field.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Élément manquant : ${selector}`);
    }
    return element;
  }

  private get kind(): MapPoint["kind"] {
    const { kind } = this.field.dataset;
    return kind === "activity" || kind === "accommodation" ? kind : "stop";
  }

  private get query(): HTMLInputElement {
    return this.find<HTMLInputElement>("[data-place-query]");
  }

  private get list(): HTMLElement {
    return this.find("[data-place-suggestions]");
  }

  private handleInput(): void {
    this.clearPosition();
    this.closeSuggestions();
    this.showStatus(searchHint);
    this.scheduleSuggestions();
  }

  private scheduleSuggestions(): void {
    const isPlaced = this.find<HTMLInputElement>('input[name="latitude"]').value !== "";
    if (!isPlaced && this.query.value.trim().length >= minimumQueryLength) {
      this.timer = window.setTimeout(() => void this.suggest(suggestPlaces), typingDelay);
    }
  }

  private handleKey(event: KeyboardEvent): void {
    const isOpen = this.places.length > 0;
    if (event.key === "Enter") {
      event.preventDefault();
      if (isOpen) {
        this.choose(Math.max(this.activeIndex, 0));
      } else if (this.query.value.trim() !== "") {
        void this.suggest(searchPlaces);
      }
      return;
    }
    if (!isOpen) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      this.activate((Math.max(this.activeIndex + step, -1) + this.places.length) % this.places.length);
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this.closeSuggestions();
    }
  }

  private async suggest(find: PlaceFinder): Promise<void> {
    this.closeSuggestions();
    const request = new AbortController();
    this.request = request;
    try {
      const places = await find(this.query.value.trim(), request.signal);
      if (!request.signal.aborted) {
        this.showSuggestions(places);
      }
    } catch {
      if (!request.signal.aborted) {
        this.showStatus(find === searchPlaces ? unavailableMessage : retryMessage);
      }
    }
  }

  private showSuggestions(places: Place[]): void {
    this.places = places;
    this.showStatus(places.length === 0 ? "Aucun lieu trouvé. Placez-le sur la carte." : "Choisissez un lieu dans la liste.");
    this.list.replaceChildren(...places.map((place, index) => this.createOption(place, index)));
    this.list.hidden = places.length === 0;
    this.query.setAttribute("aria-expanded", String(places.length > 0));
  }

  private createOption({ name, detail }: Place, index: number): HTMLLIElement {
    const option = document.createElement("li");
    option.id = `${this.list.id}-${index}`;
    option.role = "option";
    option.ariaSelected = "false";
    option.className = "suggestion";
    const title = document.createElement("strong");
    title.textContent = name;
    const hint = document.createElement("span");
    hint.className = "hint";
    hint.textContent = detail;
    option.append(title, hint);
    option.addEventListener("click", () => this.choose(index));
    return option;
  }

  private activate(index: number): void {
    this.activeIndex = index;
    [...this.list.children].forEach((option, position) => {
      option.ariaSelected = String(position === index);
    });
    const active = this.list.children[index];
    active?.scrollIntoView({ block: "nearest" });
    this.query.setAttribute("aria-activedescendant", active?.id ?? "");
  }

  private choose(index: number): void {
    const place = this.places[index];
    if (!place) {
      return;
    }
    this.closeSuggestions();
    this.query.value = place.name.slice(0, this.query.maxLength);
    this.select(place.latitude, place.longitude);
  }

  private closeSuggestions(): void {
    window.clearTimeout(this.timer);
    this.request?.abort();
    this.places = [];
    this.activeIndex = -1;
    this.list.hidden = true;
    this.query.setAttribute("aria-expanded", "false");
    this.query.removeAttribute("aria-activedescendant");
  }

  private select(latitude: number, longitude: number): void {
    this.find<HTMLInputElement>('input[name="latitude"]').value = latitude.toFixed(coordinateDigits);
    this.find<HTMLInputElement>('input[name="longitude"]').value = longitude.toFixed(coordinateDigits);
    this.showStatus("Lieu enregistré sur la carte.");
    this.showMarker([latitude, longitude]);
  }

  private showMarker(position: L.LatLngTuple): void {
    if (!this.map) {
      return;
    }
    this.marker?.remove();
    this.marker = createPlacePin(position, this.kind).addTo(this.map);
    this.map.setView(position, Math.max(this.map.getZoom(), 12));
  }

  private useMap(map: L.Map): void {
    this.map = map;
    map.on("click", ({ latlng }) => {
      this.select(latlng.lat, latlng.lng);
      void this.nameFromPosition(latlng);
    });
  }

  private clearPosition(): void {
    this.find<HTMLInputElement>('input[name="latitude"]').value = "";
    this.find<HTMLInputElement>('input[name="longitude"]').value = "";
  }

  private async nameFromPosition({ lat, lng }: L.LatLng): Promise<void> {
    if (this.query.value.trim() !== "") {
      return;
    }
    try {
      const response = await fetch(`${reverseUrl}&lat=${lat}&lon=${lng}`);
      const place: { name?: string } = await response.json();
      this.query.value ||= place.name ?? "";
    } catch {
      this.showStatus("Lieu enregistré. Donnez-lui un nom.");
    }
  }

  private toggleMap(): void {
    const container = this.find("[data-place-map]");
    container.hidden = !container.hidden;
    if (container.hidden || this.map) {
      return;
    }
    const map = createMap(container);
    this.useMap(map);
    const latitude = this.find<HTMLInputElement>('input[name="latitude"]').value;
    if (latitude !== "") {
      this.showMarker([Number(latitude), Number(this.find<HTMLInputElement>('input[name="longitude"]').value)]);
      return;
    }
    const { nearLatitude, nearLongitude } = this.field.dataset;
    if (nearLatitude !== undefined && nearLongitude !== undefined) {
      map.setView([Number(nearLatitude), Number(nearLongitude)], nearbyZoom);
    }
  }

  private showStatus(message: string): void {
    this.find("[data-place-status]").textContent = message;
  }
}
