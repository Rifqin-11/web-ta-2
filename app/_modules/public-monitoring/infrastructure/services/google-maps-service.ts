/**
 * Google Maps Service menggunakan JavaScript API (browser)
 * untuk geocoding dan directions dengan referer restrictions support
 */

// Type definitions untuk Google Maps JavaScript API
type GoogleMapsGeocoder = {
  geocode: (
    request: {
      address: string;
      bounds?: unknown;
      region?: string;
    },
    callback?: (results: unknown[], status: string) => void,
  ) => Promise<{
    results: Array<{
      formatted_address: string;
      geometry: {
        location: {
          lat: () => number;
          lng: () => number;
        };
      };
      address_components?: Array<{
        long_name: string;
        short_name: string;
      }>;
    }>;
  }>;
};

type GoogleMapsDirectionsService = {
  route: (
    request: {
      origin: unknown;
      destination: unknown;
      travelMode: unknown;
      region?: string;
      language?: string;
    },
    callback?: (result: unknown, status: string) => void,
  ) => Promise<{
    routes: Array<{
      overview_polyline: string;
      overview_path: Array<{
        lat: () => number;
        lng: () => number;
      }>;
      legs: Array<{
        distance?: { text: string };
        duration?: { text: string };
        steps: Array<{
          distance?: { text: string };
          duration?: { text: string };
          instructions: string;
          start_location: {
            lat: () => number;
            lng: () => number;
          };
          end_location: {
            lat: () => number;
            lng: () => number;
          };
          polyline?: { points: string };
        }>;
      }>;
    }>;
  }>;
};

declare global {
  interface Window {
    google?: {
      maps?: {
        Geocoder?: new () => GoogleMapsGeocoder;
        DirectionsService?: new () => GoogleMapsDirectionsService;
        TravelMode?: {
          WALKING: unknown;
          DRIVING: unknown;
          BICYCLING: unknown;
          TRANSIT: unknown;
        };
        LatLng?: new (lat: number, lng: number) => unknown;
        LatLngBounds?: new (sw?: unknown, ne?: unknown) => unknown;
      };
    };
  }
}

export type PlaceLocation = {
  name: string;
  address: string;
  lat: number;
  lng: number;
};

export type WalkingStep = {
  distance: string; // e.g., "500 m"
  duration: string; // e.g., "6 mins"
  instructions: string;
  startLocation: { lat: number; lng: number };
  endLocation: { lat: number; lng: number };
  polyline: string; // encoded polyline
};

export type WalkingRoute = {
  steps: WalkingStep[];
  totalDistance: string;
  totalDuration: string;
  overviewPolyline: string; // encoded polyline
  decodedPath: [number, number][]; // decoded path untuk peta
};

export class GoogleMapsService {
  // Koordinat UNDIP Tembalang untuk bias pencarian
  private static readonly UNDIP_CENTER = { lat: -7.055, lng: 110.4381 };
  private static readonly UNDIP_BOUNDS = {
    southwest: { lat: -7.065, lng: 110.428 },
    northeast: { lat: -7.045, lng: 110.448 },
  };

  private geocoder: GoogleMapsGeocoder | null = null;
  private directionsService: GoogleMapsDirectionsService | null = null;

  constructor() {
    // Initialize akan dipanggil saat google maps sudah ready
  }

  /**
   * Initialize services (dipanggil setelah Google Maps loaded)
   */
  private ensureServicesLoaded(): boolean {
    if (!window.google?.maps) {
      console.error("Google Maps JavaScript API belum loaded");
      return false;
    }

    if (!this.geocoder && window.google.maps.Geocoder) {
      this.geocoder = new window.google.maps.Geocoder();
    }

    if (!this.directionsService && window.google.maps.DirectionsService) {
      this.directionsService = new window.google.maps.DirectionsService();
    }

    return !!(this.geocoder && this.directionsService);
  }

  /**
   * Geocode address atau nama tempat menjadi koordinat
   * Dengan bias ke area UNDIP Tembalang menggunakan JavaScript API
   */
  async geocodePlace(query: string): Promise<PlaceLocation | null> {
    if (!this.ensureServicesLoaded() || !this.geocoder) {
      console.error("Geocoder not available");
      return null;
    }

    try {
      // Untuk query pendek atau tidak spesifik, tambahkan context "UNDIP"
      let searchQuery = query.trim();
      const isShortQuery = searchQuery.length < 10;
      const hasUndipContext = /undip|diponegoro|tembalang|semarang/i.test(
        searchQuery,
      );

      if (isShortQuery && !hasUndipContext) {
        searchQuery = `${searchQuery} UNDIP Tembalang Semarang`;
      }

      console.log(`🔍 Geocoding: "${query}" → "${searchQuery}"`);

      // Create bounds using Google Maps API (already checked in ensureServicesLoaded)
      const maps = window.google!.maps!;
      const LatLngBounds = maps.LatLngBounds;
      const LatLng = maps.LatLng;

      if (!LatLngBounds || !LatLng) {
        console.error("Google Maps LatLngBounds or LatLng not available");
        return null;
      }

      const bounds = new LatLngBounds(
        new LatLng(
          GoogleMapsService.UNDIP_BOUNDS.southwest.lat,
          GoogleMapsService.UNDIP_BOUNDS.southwest.lng,
        ),
        new LatLng(
          GoogleMapsService.UNDIP_BOUNDS.northeast.lat,
          GoogleMapsService.UNDIP_BOUNDS.northeast.lng,
        ),
      );

      const result = await this.geocoder.geocode({
        address: searchQuery,
        bounds: bounds,
        region: "id",
      });

      if (!result.results || result.results.length === 0) {
        console.warn(`❌ Geocoding failed for "${query}": No results found`);
        return null;
      }

      const firstResult = result.results[0];
      const location = firstResult.geometry.location;

      // Ekstrak nama yang lebih readable
      let placeName = firstResult.formatted_address.split(",")[0];

      // Jika ada address_components, coba ambil nama yang lebih spesifik
      if (
        firstResult.address_components &&
        firstResult.address_components.length > 0
      ) {
        const mainComponent = firstResult.address_components[0];
        if (mainComponent.long_name) {
          placeName = mainComponent.long_name;
        }
      }

      console.log(
        `✅ Found: "${placeName}" at ${location.lat()}, ${location.lng()}`,
      );

      return {
        name: placeName,
        address: firstResult.formatted_address,
        lat: location.lat(),
        lng: location.lng(),
      };
    } catch (error) {
      console.error("Geocoding error:", error);
      return null;
    }
  }

  /**
   * Mendapatkan rute jalan kaki dari origin ke destination
   * Menggunakan JavaScript API DirectionsService
   */
  async getWalkingDirections(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
  ): Promise<WalkingRoute | null> {
    if (!this.ensureServicesLoaded() || !this.directionsService) {
      console.error("DirectionsService not available");
      return null;
    }

    try {
      // Already checked in ensureServicesLoaded
      const maps = window.google!.maps!;
      const LatLng = maps.LatLng;
      const TravelMode = maps.TravelMode;

      if (!LatLng || !TravelMode) {
        console.error("Google Maps LatLng or TravelMode not available");
        return null;
      }

      const result = await this.directionsService.route({
        origin: new LatLng(origin.lat, origin.lng),
        destination: new LatLng(destination.lat, destination.lng),
        travelMode: TravelMode.WALKING,
        region: "id",
        language: "id",
      });

      if (!result.routes || result.routes.length === 0) {
        console.error("Directions API: No routes found");
        return null;
      }

      const route = result.routes[0];
      const leg = route.legs[0];

      if (!leg) {
        console.error("Directions API: No leg found");
        return null;
      }

      const steps: WalkingStep[] = leg.steps.map((step) => ({
        distance: step.distance?.text || "",
        duration: step.duration?.text || "",
        instructions: step.instructions.replace(/<[^>]*>/g, ""), // Strip HTML
        startLocation: {
          lat: step.start_location.lat(),
          lng: step.start_location.lng(),
        },
        endLocation: {
          lat: step.end_location.lat(),
          lng: step.end_location.lng(),
        },
        polyline: step.polyline?.points || "",
      }));

      const overviewPolyline = route.overview_polyline || "";
      const overviewPath = route.overview_path || [];
      const decodedPath: [number, number][] = overviewPath.map((latLng) => [
        latLng.lat(),
        latLng.lng(),
      ]);

      return {
        steps,
        totalDistance: leg.distance?.text || "",
        totalDuration: leg.duration?.text || "",
        overviewPolyline,
        decodedPath,
      };
    } catch (error) {
      console.error("Walking directions error:", error);
      return null;
    }
  }

  /**
   * Cari halte terdekat dari koordinat tertentu
   */
  findNearestHalte(
    location: { lat: number; lng: number },
    haltes: Array<{ id: string; name: string; lat: number; lng: number }>,
  ): { id: string; name: string; lat: number; lng: number } | null {
    if (!haltes || haltes.length === 0) {
      return null;
    }

    let nearest = haltes[0];
    let minDistance = this.calculateDistance(location, haltes[0]);

    for (const halte of haltes) {
      const distance = this.calculateDistance(location, halte);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = halte;
      }
    }

    return nearest;
  }

  /**
   * Hitung jarak Haversine antara dua koordinat (dalam meter)
   */
  private calculateDistance(
    point1: { lat: number; lng: number },
    point2: { lat: number; lng: number },
  ): number {
    const R = 6371e3; // Earth radius in meters
    const φ1 = (point1.lat * Math.PI) / 180;
    const φ2 = (point2.lat * Math.PI) / 180;
    const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
    const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  /**
   * Format jarak dalam meter ke format yang readable
   */
  formatDistance(meters: number): string {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(1)} km`;
  }
}
