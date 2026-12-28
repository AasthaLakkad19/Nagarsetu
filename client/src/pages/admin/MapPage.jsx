import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useLoad } from '../../hooks.js';
import { Spinner, inputCls } from '../../components/ui.jsx';
import { PageTitle, STATUS_HEX } from '../../components/shared.jsx';
export default function MapPage() {
  const [status, setStatus] = useState('');
  const { data, err } = useLoad('/admin/map', { status: status || undefined });
  return (<><PageTitle action={<select aria-label="Status" className={inputCls + ' !mt-0'} value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{Object.keys(STATUS_HEX).map(s => <option key={s}>{s}</option>)}</select>}>Complaint Map</PageTitle>
    {err && <p role="alert" className="text-red-600">{err}</p>}{!data ? <Spinner /> : <>
      <div className="mb-3 flex flex-wrap gap-3 text-xs">{Object.entries(STATUS_HEX).map(([s, c]) => <span key={s} className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-full" style={{ background: c }} />{s}</span>)}</div>
      <p className="mb-2 text-sm text-slate-500">{data.length} complaints with coordinates</p>
      <MapContainer center={[22.3039, 70.8022]} zoom={12} style={{ height: 520, borderRadius: 12 }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {data.map(c => <CircleMarker key={c._id} center={[c.location.latitude, c.location.longitude]} radius={c.priority === 'Critical' ? 11 : 8} pathOptions={{ color: STATUS_HEX[c.status], fillColor: STATUS_HEX[c.status], fillOpacity: 0.75 }}>
          <Popup><b>{c.complaintId}</b><br />{c.title}<br />{c.status} · {c.priority}<br /><Link to={`/admin/complaints/${c._id}`}>Open</Link></Popup></CircleMarker>)}
      </MapContainer></>}</>);
}
