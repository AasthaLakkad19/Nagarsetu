import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import icon from 'leaflet/dist/images/marker-icon.png';
import icon2x from 'leaflet/dist/images/marker-icon-2x.png';
import shadow from 'leaflet/dist/images/marker-shadow.png';
import { useEffect } from 'react';
L.Marker.prototype.options.icon = L.icon({ iconUrl: icon, iconRetinaUrl: icon2x, shadowUrl: shadow, iconSize: [25, 41], iconAnchor: [12, 41] });
const Clicker = ({ onPick }) => { useMapEvents({ click: e => onPick(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6)) }); return null; };
const Recenter = ({ pos }) => { const m = useMap(); useEffect(() => { if (pos) m.setView(pos, Math.max(m.getZoom(), 15)); }, [pos && pos[0], pos && pos[1]]); return null; };
export default function LocationPicker({ lat, lng, onPick, height = 280 }) {
  const ok = lat !== '' && lat != null && lng !== '' && lng != null && !isNaN(Number(lat)) && !isNaN(Number(lng));
  const pos = ok ? [Number(lat), Number(lng)] : null;
  return (
    <MapContainer center={pos || [22.3039, 70.8022]} zoom={13} style={{ height, width: '100%', borderRadius: 12 }} scrollWheelZoom={false}>
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {onPick && <Clicker onPick={onPick} />}{pos && <Marker position={pos} />}<Recenter pos={pos} />
    </MapContainer>);
}
