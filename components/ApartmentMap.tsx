"use client";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";

type Apartment = { id: string; name: string; address?: string | null; monthly: number; deposit?: number | null; latitude?: number | null; longitude?: number | null };
const markerIcon = new L.Icon({ iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png", iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png", shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png", iconSize: [25,41], iconAnchor: [12,41], popupAnchor: [1,-34], shadowSize: [41,41] });
function FitMarkers({ apartments }: { apartments: Apartment[] }) {
  const map = useMap();
  useEffect(() => {
    const points = apartments.filter(a => a.latitude != null && a.longitude != null).map(a => [a.latitude!, a.longitude!] as [number,number]);
    if (points.length === 1) map.setView(points[0], 15);
    else if (points.length > 1) map.fitBounds(points, { padding: [35,35], maxZoom: 15 });
  }, [apartments, map]);
  return null;
}
export default function ApartmentMap({ apartments, onSelect }: { apartments: Apartment[]; onSelect: (id: string) => void }) {
  const located = apartments.filter(a => a.latitude != null && a.longitude != null);
  return <MapContainer center={[14.85,120.82]} zoom={11} scrollWheelZoom className="map">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <FitMarkers apartments={located} />
    {located.map(a => <Marker key={a.id} position={[a.latitude!,a.longitude!]} icon={markerIcon} eventHandlers={{ click: () => onSelect(a.id) }}>
      <Popup><div className="map-popup"><strong>{a.name}</strong><span>{a.address || "Address not provided"}</span><br/><b>₱{a.monthly.toLocaleString("en-PH")} / month</b>{a.deposit != null && <><br/><span>Deposit: ₱{a.deposit.toLocaleString("en-PH")}</span></>}</div></Popup>
    </Marker>)}
  </MapContainer>;
}
