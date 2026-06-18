import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface RouteMapProps {
  routeCoordinates?: { lat: number; lng: number }[];
  progress: number; // 0 to 100
  donorName: string;
  ngoName: string;
}

export default function RouteMap({ routeCoordinates, progress, donorName, ngoName }: RouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const progressPolylineRef = useRef<L.Polyline | null>(null);
  const donorMarkerRef = useRef<L.Marker | null>(null);
  const ngoMarkerRef = useRef<L.Marker | null>(null);
  const volunteerMarkerRef = useRef<L.Marker | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Helper to check dark mode
  const isDarkMode = () => {
    return document.documentElement.classList.contains('dark');
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Use absolute coordinates if none are specified
    const coords = routeCoordinates && routeCoordinates.length > 0 
      ? routeCoordinates 
      : [
          { lat: 40.7250, lng: -74.0155 }, // Golden Grain Bakery
          { lat: 40.7180, lng: -74.0110 }, // Midpoint
          { lat: 40.7128, lng: -74.0060 }  // Hope Shelter
        ];

    const startPoint = coords[0];
    const endPoint = coords[coords.length - 1];

    // Create Map
    const map = L.map(mapContainerRef.current, {
      center: [ (startPoint.lat + endPoint.lat) / 2, (startPoint.lng + endPoint.lng) / 2 ],
      zoom: 14,
      zoomControl: true,
      attributionControl: false
    });

    mapRef.current = map;

    // Add Tile Layer
    const tileUrl = isDarkMode()
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    
    const tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 19
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    // Custom Styled Div Icons
    const donorDivIcon = L.divIcon({
      html: `<div class="group relative flex items-center justify-center">
               <div class="absolute -top-10 bg-slate-900 text-white text-[9px] font-sans px-2 py-0.5 rounded shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">Pickup: ${donorName}</div>
               <div class="w-8 h-8 rounded-full bg-amber-500 border-2 border-white shadow-lg flex items-center justify-center text-xs animate-pulse">🏪</div>
             </div>`,
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const ngoDivIcon = L.divIcon({
      html: `<div class="group relative flex items-center justify-center">
               <div class="absolute -top-10 bg-slate-900 text-white text-[9px] font-sans px-2 py-0.5 rounded shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">Delivery: ${ngoName}</div>
               <div class="w-8 h-8 rounded-full bg-emerald-600 border-2 border-white shadow-lg flex items-center justify-center text-xs">🏥</div>
             </div>`,
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const startLatlng = L.latLng(startPoint.lat, startPoint.lng);
    const endLatlng = L.latLng(endPoint.lat, endPoint.lng);

    // Create Markers
    const donorMarker = L.marker(startLatlng, { icon: donorDivIcon }).addTo(map);
    const ngoMarker = L.marker(endLatlng, { icon: ngoDivIcon }).addTo(map);

    donorMarker.bindPopup(`<b>Collection</b><br/>${donorName}`).openPopup();
    ngoMarker.bindPopup(`<b>Destination NGO</b><br/>${ngoName}`);

    donorMarkerRef.current = donorMarker;
    ngoMarkerRef.current = ngoMarker;

    // Draw route path
    const latlngs = coords.map(c => L.latLng(c.lat, c.lng));
    const routePolyline = L.polyline(latlngs, {
      color: '#cbd5e1', // dry slate color for background route
      weight: 4,
      dashArray: '5, 8',
      lineCap: 'round'
    }).addTo(map);
    routePolylineRef.current = routePolyline;

    // Active progress line overlay
    const progressPolyline = L.polyline([], {
      color: '#6366f1', // Indogo colored active path
      weight: 5,
      lineCap: 'round'
    }).addTo(map);
    progressPolylineRef.current = progressPolyline;

    // Create floating interactive vehicle marker
    const volunteerDivIcon = L.divIcon({
      html: `<div class="relative w-8 h-8 flex items-center justify-center bg-indigo-600 rounded-full border-2 border-white shadow-xl">
               <span class="text-sm">🚴</span>
               <div class="absolute inset-0 bg-indigo-500 rounded-full scale-125 opacity-20 -z-10 animate-ping"></div>
             </div>`,
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const volunteerMarker = L.marker(startLatlng, { icon: volunteerDivIcon }).addTo(map);
    volunteerMarker.bindPopup(`<b>Live Dispatch</b><br/>Rescue in transit...`);
    volunteerMarkerRef.current = volunteerMarker;

    // View bounding fitting
    try {
      const group = L.featureGroup([donorMarker, ngoMarker]);
      map.fitBounds(group.getBounds().pad(0.15));
    } catch (e) {
      // safe fallback if bounds compute is empty
    }

    // Refresh layout to trigger correctly inside dynamic flex boxes
    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [routeCoordinates]);

  // Update dynamic progress overlay and volunteer marker positioning
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const coords = routeCoordinates && routeCoordinates.length > 0 
      ? routeCoordinates 
      : [
          { lat: 40.7250, lng: -74.0155 },
          { lat: 40.7180, lng: -74.0110 },
          { lat: 40.7128, lng: -74.0060 }
        ];

    if (coords.length === 0) return;

    // Calculate interpolated positioning along multi-segment polyline path
    const points: L.LatLng[] = coords.map(c => L.latLng(c.lat, c.lng));
    
    // Total path length computation
    let totalLength = 0;
    const segments: { start: L.LatLng; end: L.LatLng; length: number }[] = [];
    
    for (let i = 0; i < points.length - 1; i++) {
      const d = map.distance(points[i], points[i+1]);
      totalLength += d;
      segments.push({ start: points[i], end: points[i+1], length: d });
    }

    const targetDistance = (progress / 100) * totalLength;
    
    // Line trace coordinates up to progress
    let accumulated = 0;
    const pathTraceLatlngs: L.LatLng[] = [points[0]];
    let currentPos: L.LatLng = points[0];

    for (const seg of segments) {
      if (accumulated + seg.length <= targetDistance) {
        pathTraceLatlngs.push(seg.end);
        accumulated += seg.length;
        currentPos = seg.end;
      } else {
        // Interpolate this segment
        const remaining = targetDistance - accumulated;
        const ratio = seg.length > 0 ? (remaining / seg.length) : 1;
        const interpolatedLat = seg.start.lat + (seg.end.lat - seg.start.lat) * ratio;
        const interpolatedLng = seg.start.lng + (seg.end.lng - seg.start.lng) * ratio;
        currentPos = L.latLng(interpolatedLat, interpolatedLng);
        pathTraceLatlngs.push(currentPos);
        break;
      }
    }

    // Update progress polyline coordinates
    if (progressPolylineRef.current) {
      progressPolylineRef.current.setLatLngs(pathTraceLatlngs);
    }

    // Update volunteer tracking icon position
    if (volunteerMarkerRef.current) {
      volunteerMarkerRef.current.setLatLngs([currentPos]); // set position
      volunteerMarkerRef.current.setLatLng(currentPos);
    }
  }, [progress, routeCoordinates]);

  // Handle tile dark mode swap dynamically on document class changes
  useEffect(() => {
    const handleObserver = () => {
      if (!tileLayerRef.current) return;
      const tileUrl = isDarkMode()
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
      tileLayerRef.current.setUrl(tileUrl);
    };

    const observer = new MutationObserver(handleObserver);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="w-full h-full rounded-xl overflow-hidden shadow-inner border border-slate-205 dark:border-slate-800 relative z-10">
      <div ref={mapContainerRef} className="w-full h-full" style={{ minHeight: '220px' }} />
    </div>
  );
}
