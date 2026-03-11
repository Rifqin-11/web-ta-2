import { STOP_LOCATIONS } from "../../infrastructure/data/undip-transit-data";

export type HaltePoint = {
  id: string;
  name: string;
  lat: number;
  lng: number;
};

export const MOCK_HALTES: HaltePoint[] = STOP_LOCATIONS.map((stop, index) => ({
  id: `halte-${index + 1}`,
  name: stop.name,
  lat: stop.lat,
  lng: stop.lng,
}));
