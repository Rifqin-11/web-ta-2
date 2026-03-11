import type { BuggyRepository } from "../../domain/repositories/buggy-repository";
import type { Buggy, CrowdLevel } from "../../domain/entities/buggy";
import { OFFICIAL_ROUTE_PATH, SOURCE_BUGGIES } from "../data/undip-transit-data";

function findNearestPathIndex(lat: number, lng: number): number {
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  OFFICIAL_ROUTE_PATH.forEach(([pathLat, pathLng], index) => {
    const distance = Math.hypot(pathLat - lat, pathLng - lng);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });

  return nearestIndex;
}

function toCrowdLevel(passengers: number, capacity: number): CrowdLevel {
  const ratio = capacity ? passengers / capacity : 0;
  if (ratio >= 0.9) return "PENUH";
  if (ratio >= 0.65) return "HAMPIR_PENUH";
  return "LONGGAR";
}

const seededBuggies: Buggy[] = SOURCE_BUGGIES.map((source) => ({
  id: `buggy-${source.id}`,
  code: source.id.toString().padStart(2, "0"),
  name: source.name,
  routeLabel: source.stops[(source.currentStopIndex + 1) % source.stops.length] ?? source.stops[0] ?? "-",
  tripId: `#2${source.id.toString().padStart(3, "0")}`,
  etaMinutes: source.eta,
  speedKmh: 14 + (source.id % 6),
  crowdLevel: toCrowdLevel(source.passengers, source.capacity),
  passengers: source.passengers,
  capacity: source.capacity,
  tag: source.tag,
  updatedAt: "06.30",
  currentStopIndex: source.currentStopIndex,
  stops: source.stops,
  pathCursor: findNearestPathIndex(source.lat, source.lng),
  position: { lat: source.lat, lng: source.lng },
}));

export class MockBuggyRepository implements BuggyRepository {
  async getLiveBuggies(): Promise<Buggy[]> {
    return Promise.resolve(seededBuggies);
  }
}
