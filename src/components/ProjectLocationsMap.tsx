import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { GeoPoint } from "../types";

interface MapItem {
  project: string;
  developer: string;
  latitude?: number;
  longitude?: number;
  isApproximateLocation?: boolean;
  stage?: string;
  possession?: string;
  sqftPrice?: string;
  distance?: string; // competitor specific
  projectType?: string; // competitor specific
}

interface ProjectLocationsMapProps {
  mapCenter?: GeoPoint;
  items: MapItem[];
}

export function ProjectLocationsMap({ mapCenter, items }: ProjectLocationsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapCenter || !mapContainerRef.current) return;

    // Destroy existing map if it already exists to allow re-rendering properly
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    try {
      const map = L.map(mapContainerRef.current).setView([mapCenter.lat, mapCenter.lng], 14);
      mapInstanceRef.current = map;

      const maptilerKey = (import.meta as any).env?.VITE_MAPTILER_API_KEY || "";
      const tileUrl = maptilerKey
        ? `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${maptilerKey}`
        : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
      const attribution = maptilerKey
        ? '© <a href="https://www.maptiler.com/copyright/">MapTiler</a> © OpenStreetMap contributors'
        : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

      L.tileLayer(tileUrl, {
        attribution,
        tileSize: maptilerKey ? 512 : 256,
        zoomOffset: maptilerKey ? -1 : 0,
      }).addTo(map);

      const latLngs: L.LatLngTuple[] = [];

      items.forEach((item, index) => {
        if (item.latitude === undefined || item.longitude === undefined) return;

        const pinColor = item.isApproximateLocation ? "#9CA3AF" : "#10B981"; // Slate-400 vs Emerald-500
        const strokeColor = item.isApproximateLocation ? "#4B5563" : "#047857";

        // SVG direct custom pin for beautiful consistent markers
        const customIcon = L.divIcon({
          html: `
            <div style="position: relative; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center;">
              <svg viewBox="0 0 24 24" style="width: 30px; height: 30px; fill: ${pinColor}; stroke: ${strokeColor}; stroke-width: 1.5; display: block;">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
              </svg>
              <span style="position: absolute; top: 4px; left: 0; right: 0; text-align: center; color: #ffffff; font-size: 11px; font-weight: bold; font-family: system-ui, -apple-system, sans-serif; line-height: 1;">
                ${index + 1}
              </span>
            </div>
          `,
          className: "custom-leaflet-marker",
          iconSize: [30, 30],
          iconAnchor: [15, 30],
          popupAnchor: [0, -30],
        });

        const marker = L.marker([item.latitude, item.longitude], { icon: customIcon }).addTo(map);
        latLngs.push([item.latitude, item.longitude]);

        const contentString = `
          <div style="font-family: system-ui, -apple-system, sans-serif; padding: 4px; max-width: 240px; color: #1F2937;">
            <h4 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 600; color: #0F172A;">${index + 1}. ${item.project}</h4>
            <p style="margin: 0 0 4px 0; font-size: 12px; color: #4B5563;"><strong>Developer:</strong> ${item.developer}</p>
            ${item.stage ? `<p style="margin: 0 0 4px 0; font-size: 11px; color: #6B7280;"><strong>Stage:</strong> ${item.stage}</p>` : ""}
            ${item.possession ? `<p style="margin: 0 0 4px 0; font-size: 11px; color: #6B7280;"><strong>Possession:</strong> ${item.possession}</p>` : ""}
            ${item.sqftPrice ? `<p style="margin: 0 0 4px 0; font-size: 11px; color: #6B7280;"><strong>Price/Sqft:</strong> ₹${item.sqftPrice}</p>` : ""}
            ${item.distance ? `<p style="margin: 0 0 4px 0; font-size: 11px; color: #6B7280;"><strong>Distance:</strong> ${item.distance}</p>` : ""}
            ${item.projectType ? `<p style="margin: 0 0 4px 0; font-size: 11px; color: #6B7280;"><strong>Type:</strong> ${item.projectType}</p>` : ""}
            <div style="margin-top: 6px; padding-top: 4px; border-top: 1px solid #E5E7EB; font-size: 10px; color: ${item.isApproximateLocation ? "#6B7280" : "#047857"}; font-style: italic;">
              ${item.isApproximateLocation ? "● Approximate area marker" : "● Confirmed project location"}
            </div>
          </div>
        `;
        marker.bindPopup(contentString);
      });

      if (latLngs.length > 0) {
        const bounds = L.latLngBounds(latLngs);
        map.fitBounds(bounds, { padding: [30, 30] });
      }
    } catch (err) {
      console.error("Error drawing Leaflet Map:", err);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mapCenter, items]);

  if (!items || items.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 text-zinc-400 text-sm" id="map-no-items">
        📍 No projects available to map
      </div>
    );
  }

  if (!mapCenter) {
    return (
      <div className="flex items-center justify-center h-64 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 text-zinc-400 text-sm" id="map-unavailable">
        📍 Map unavailable for this report
      </div>
    );
  }

  return (
    <div className="w-full">
      <div
        ref={mapContainerRef}
        className="w-full h-[400px] rounded-xl border border-zinc-200 overflow-hidden bg-zinc-100 z-10"
      />
      <div className="flex items-center gap-4 mt-3 text-xs text-zinc-500">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-emerald-700" />
          <span>Confirmed project location</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-zinc-400 border border-zinc-600" />
          <span>Approximate area marker</span>
        </div>
      </div>
    </div>
  );
}
