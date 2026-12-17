import { Capacitor } from '@capacitor/core';
import { Geolocation, type Position } from '@capacitor/geolocation';

export interface GeoSample {
  lat: number;
  lng: number;
  accuracy: number;
  speedMs: number | null;
  timestamp: number;
}

export type LocationPermissionResult = 'granted' | 'denied' | 'web_fallback';

/**
 * Calcula la distancia entre dos coordenadas GPS usando la fórmula de Haversine (en km).
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Radio medio de la Tierra en km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isNativeLocationAvailable(): boolean {
  return Capacitor.isNativePlatform();
}

export async function requestWalkLocationPermission(): Promise<LocationPermissionResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      const current = await Geolocation.checkPermissions();
      if (current.location === 'granted' || current.coarseLocation === 'granted') {
        return 'granted';
      }
      const requested = await Geolocation.requestPermissions({
        permissions: ['location'],
      });
      if (
        requested.location === 'granted' ||
        requested.coarseLocation === 'granted'
      ) {
        return 'granted';
      }
      return 'denied';
    } catch {
      return 'denied';
    }
  }

  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return 'denied';
  }
  return 'web_fallback';
}

function toFriendlyGeoError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('denied') || lower.includes('permission')) {
    return 'No hay permiso de ubicación por ahora. Igual podés seguir contando tu caminata por tiempo tranquilo o anotarla a mano.';
  }
  if (lower.includes('timeout') || lower.includes('unavailable')) {
    return 'El GPS está tardando en ubicarse (pasa bajo techo). Seguimos contando tu tiempo sin problemas.';
  }
  return 'El GPS no respondió en este navegador, pero podés seguir midiendo tu tiempo tranquilo o probar el modo prueba.';
}

/**
 * Inicia el seguimiento GPS usando @capacitor/geolocation y hace fallback seguro
 * a navigator.geolocation en navegadores o vistas previas.
 */
export async function startWalkGeolocationWatch(
  onSample: (sample: GeoSample) => void,
  onWarning: (message: string) => void
): Promise<() => Promise<void>> {
  let stopped = false;

  if (Capacitor.isNativePlatform()) {
    try {
      const watchId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 4000,
        },
        (position: Position | null, err?: unknown) => {
          if (stopped) return;
          if (err) {
            onWarning(toFriendlyGeoError(err));
            return;
          }
          if (!position) return;
          onSample({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy ?? 25,
            speedMs:
              typeof position.coords.speed === 'number' && position.coords.speed >= 0
                ? position.coords.speed
                : null,
            timestamp: position.timestamp || Date.now(),
          });
        }
      );

      return async () => {
        stopped = true;
        try {
          await Geolocation.clearWatch({ id: watchId });
        } catch {
          // ignorar
        }
      };
    } catch (err) {
      onWarning(toFriendlyGeoError(err));
      return async () => {
        stopped = true;
      };
    }
  }

  // En navegador: intentar @capacitor/geolocation web wrapper o navigator.geolocation
  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    const webWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (stopped) return;
        onSample({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? 30,
          speedMs:
            typeof pos.coords.speed === 'number' && pos.coords.speed >= 0
              ? pos.coords.speed
              : null,
          timestamp: pos.timestamp || Date.now(),
        });
      },
      (geoErr) => {
        if (stopped) return;
        onWarning(toFriendlyGeoError(geoErr));
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 4000,
      }
    );

    return async () => {
      stopped = true;
      try {
        navigator.geolocation.clearWatch(webWatchId);
      } catch {
        // ignorar
      }
    };
  }

  onWarning(
    'Este dispositivo o navegador no comparte GPS acá. Igual podés contar tus minutos caminando tranquilo.'
  );
  return async () => {
    stopped = true;
  };
}
