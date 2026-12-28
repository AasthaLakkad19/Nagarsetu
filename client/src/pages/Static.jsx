import { PageHead } from '../components/ui.jsx';
import { Megaphone, ClipboardCheck, UserCheck, Wrench, CheckCircle2, MessageSquare } from 'lucide-react';
export function About() {
  const items = [['Mission', 'Give every citizen a simple, transparent way to report civic problems and see them resolved.'], ['Vision', 'Cities where every complaint is heard, tracked and closed with accountability.'],
    ['Objectives', 'Faster resolution, clear department ownership, open status tracking, and data to improve services.'], ['Benefits', 'Citizens get updates, officers get organised work queues, administrators get live analytics.']];
  return (<><PageHead title="About NagarSetu" sub="A digital bridge between citizens and municipal departments." />
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-12 md:grid-cols-2">{items.map(([t, d]) => <div key={t} className="card"><h2 className="text-xl font-bold">{t}</h2><p className="mt-2 text-slate-600">{d}</p></div>)}</div></>);
}
export function HowItWorks() {
  const steps = [[Megaphone, 'Citizen submits', 'Title, category, location on a map and photos.'], [ClipboardCheck, 'Unique ID and routing', 'A complaint ID is generated and the category picks the department.'],
    [UserCheck, 'Officer assigned', 'An administrator assigns an officer, who accepts the job.'], [Wrench, 'Work in progress', 'The officer posts updates and evidence photos.'],
    [CheckCircle2, 'Resolved', 'Resolution details and after-work photos are recorded.'], [MessageSquare, 'Review', 'The citizen rates the result or reopens within 14 days.']];
  return (<><PageHead title="How It Works" sub="The complete complaint lifecycle." />
    <ol className="mx-auto max-w-3xl space-y-4 px-4 py-12">{steps.map(([I, t, d], i) => (
      <li key={t} className="flex gap-4"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-royal text-white"><I size={20} /></div>
        <div className="card flex-1"><h2 className="font-bold">{i + 1}. {t}</h2><p className="text-sm text-slate-600">{d}</p></div></li>))}</ol></>);
}
