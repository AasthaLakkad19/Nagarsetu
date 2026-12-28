import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, LocateFixed, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../api.js';
import { Field, inputCls } from '../../components/ui.jsx';
import { PageTitle } from '../../components/shared.jsx';
import LocationPicker from '../../components/LocationPicker.jsx';
const STEPS = ['Complaint', 'Location', 'Evidence', 'Review'];
const MAX_MB = 5, MAX_FILES = 5;

export default function Report() {
  const [step, setStep] = useState(0), [cats, setCats] = useState([]), [e, setE] = useState({}), [busy, setBusy] = useState(false), [done, setDone] = useState(null);
  const [f, setF] = useState({ title: '', categoryId: '', subcategory: '', priority: '', description: '', state: 'Gujarat', city: 'Rajkot', area: '', street: '', landmark: '', postalCode: '', latitude: '', longitude: '' });
  const [files, setFiles] = useState([]);
  useEffect(() => { api.get('/public/categories').then(r => setCats(r.data.data)).catch(() => {}); }, []);
  useEffect(() => () => files.forEach(x => URL.revokeObjectURL(x.url)), []);
  const on = (k) => (ev) => setF({ ...f, [k]: ev.target.value });
  const cat = cats.find(c => c._id === f.categoryId);
  const validate = () => {
    const er = {};
    if (step === 0) {
      if (f.title.trim().length < 5) er.title = 'Title must be at least 5 characters';
      if (!f.categoryId) er.categoryId = 'Select a category';
      if (f.description.trim().length < 10) er.description = 'Describe the issue in at least 10 characters';
    }
    if (step === 1) {
      if (f.area.trim().length < 2) er.area = 'Enter the area';
      if (f.postalCode && !/^\d{6}$/.test(f.postalCode)) er.postalCode = 'Postal code must be 6 digits';
      if ((f.latitude === '') !== (f.longitude === '')) er.latitude = 'Provide both latitude and longitude, or leave both empty';
      if (f.latitude !== '' && (Math.abs(f.latitude) > 90 || Math.abs(f.longitude) > 180 || isNaN(f.latitude) || isNaN(f.longitude))) er.latitude = 'Invalid coordinates';
    }
    setE(er); return !Object.keys(er).length;
  };
  const next = () => validate() && setStep(step + 1);
  const addFiles = (ev) => {
    const add = [];
    for (const file of ev.target.files) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast.error(`${file.name}: only JPG, PNG or WEBP`); continue; }
      if (file.size > MAX_MB * 1048576) { toast.error(`${file.name} is larger than ${MAX_MB} MB`); continue; }
      add.push({ file, url: URL.createObjectURL(file) });
    }
    setFiles([...files, ...add].slice(0, MAX_FILES)); ev.target.value = '';
  };
  const locate = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => setF(s => ({ ...s, latitude: p.coords.latitude.toFixed(6), longitude: p.coords.longitude.toFixed(6) })), () => toast.error('Location unavailable. Click the map or enter the address manually.')) : toast.error('Location is not supported by this browser');
  const submit = async () => {
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => v !== '' && fd.append(k, v));
      files.forEach(x => fd.append('images', x.file));
      const r = await api.post('/complaints', fd); setDone(r.data.data); toast.success('Complaint submitted');
    } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  if (done) return (<div className="mx-auto max-w-lg"><div className="card text-center"><CheckCircle2 className="mx-auto text-green-600" size={48} /><h1 className="mt-2 text-2xl font-extrabold">Complaint submitted</h1>
    <p className="mt-2 text-slate-600">Your complaint ID is</p><p className="font-mono text-2xl font-bold text-royal">{done.complaintId}</p>
    <div className="mt-5 flex flex-wrap justify-center gap-3"><Link className="btn-primary" to={`/track/${done.complaintId}`}>Tracking link</Link><Link className="btn-outline" to={`/citizen/complaints/${done._id}`}>View details</Link><Link className="btn-outline" to="/citizen/complaints">My complaints</Link></div></div></div>);
  return (<div className="mx-auto max-w-3xl"><PageTitle>Report New Issue</PageTitle>
    <ol className="mb-5 flex gap-2" aria-label="Progress">{STEPS.map((s, i) => <li key={s} className={`flex-1 rounded-lg px-2 py-2 text-center text-sm font-medium ${i === step ? 'bg-royal text-white' : i < step ? 'bg-teal/15 text-teal' : 'bg-white text-slate-500 ring-1 ring-slate-200'}`}>{i + 1}. {s}</li>)}</ol>
    <div className="card space-y-4">
      {step === 0 && <>
        <Field label="Complaint title" error={e.title}><input className={inputCls} value={f.title} onChange={on('title')} maxLength={150} /></Field>
        <div className="grid gap-4 md:grid-cols-2"><Field label="Category" error={e.categoryId}><select className={inputCls} value={f.categoryId} onChange={ev => setF({ ...f, categoryId: ev.target.value, subcategory: '' })}><option value="">Select category</option>{cats.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field>
          <Field label="Subcategory"><select className={inputCls} value={f.subcategory} onChange={on('subcategory')} disabled={!cat}><option value="">Select (optional)</option>{cat?.subcategories?.map(s => <option key={s}>{s}</option>)}</select></Field></div>
        {cat && <p className="text-sm text-slate-500">This will be handled by <b>{cat.departmentId?.name}</b>. Default priority: {cat.defaultPriority}.</p>}
        <Field label="Detailed description" error={e.description}><textarea rows={5} className={inputCls} value={f.description} onChange={on('description')} maxLength={3000} /></Field>
        <Field label="Priority suggestion (optional)"><select className={inputCls} value={f.priority} onChange={on('priority')}><option value="">Let the system decide</option><option>Low</option><option>Medium</option><option>High</option></select></Field></>}
      {step === 1 && <>
        <div className="grid gap-4 md:grid-cols-3"><Field label="State"><input className={inputCls} value={f.state} onChange={on('state')} /></Field><Field label="City"><input className={inputCls} value={f.city} onChange={on('city')} /></Field><Field label="Area" error={e.area}><input className={inputCls} value={f.area} onChange={on('area')} /></Field></div>
        <div className="grid gap-4 md:grid-cols-3"><Field label="Street"><input className={inputCls} value={f.street} onChange={on('street')} /></Field><Field label="Landmark"><input className={inputCls} value={f.landmark} onChange={on('landmark')} /></Field><Field label="Postal code" error={e.postalCode}><input className={inputCls} value={f.postalCode} onChange={on('postalCode')} maxLength={6} /></Field></div>
        <div className="flex items-center justify-between"><p className="text-sm text-slate-600">Click the map to drop a pin (optional).</p><button type="button" className="btn-outline !py-1.5" onClick={locate}><LocateFixed size={16} /> Use my location</button></div>
        <LocationPicker lat={f.latitude} lng={f.longitude} onPick={(la, lo) => setF(s => ({ ...s, latitude: la, longitude: lo }))} />
        <div className="grid gap-4 md:grid-cols-2"><Field label="Latitude" error={e.latitude}><input className={inputCls} value={f.latitude} onChange={on('latitude')} /></Field><Field label="Longitude"><input className={inputCls} value={f.longitude} onChange={on('longitude')} /></Field></div></>}
      {step === 2 && <>
        <p className="text-sm text-slate-600">Add up to {MAX_FILES} photos (JPG, PNG or WEBP, max {MAX_MB} MB each). Photos are optional but help officers act faster.</p>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addFiles} disabled={files.length >= MAX_FILES} aria-label="Upload photographs" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{files.map((x, i) => <div key={x.url} className="relative"><img src={x.url} alt={`Upload ${i + 1}`} className="h-32 w-full rounded-lg object-cover" /><button type="button" aria-label="Remove image" className="absolute right-1 top-1 rounded-full bg-white p-1 shadow" onClick={() => { URL.revokeObjectURL(x.url); setFiles(files.filter((_, j) => j !== i)); }}><Trash2 size={14} className="text-red-600" /></button></div>)}</div></>}
      {step === 3 && <dl className="space-y-2 text-sm">{[['Title', f.title], ['Category', cat?.name + (f.subcategory ? ` / ${f.subcategory}` : '')], ['Department', cat?.departmentId?.name], ['Description', f.description], ['Priority suggestion', f.priority || 'System decides'],
        ['Address', [f.street, f.landmark, f.area, f.city, f.state, f.postalCode].filter(Boolean).join(', ')], ['Coordinates', f.latitude ? `${f.latitude}, ${f.longitude}` : 'Not set'], ['Photos', `${files.length} attached`]].map(([k, v]) => <div key={k} className="grid grid-cols-3 gap-2"><dt className="text-slate-500">{k}</dt><dd className="col-span-2 font-medium">{v}</dd></div>)}</dl>}
      <div className="flex justify-between pt-2"><button className="btn-outline" disabled={step === 0 || busy} onClick={() => setStep(step - 1)}>Back</button>
        {step < 3 ? <button className="btn-primary" onClick={next}>Next</button> : <button className="btn-primary" disabled={busy} onClick={submit}>{busy ? 'Submitting...' : 'Submit complaint'}</button>}</div>
    </div></div>);
}
