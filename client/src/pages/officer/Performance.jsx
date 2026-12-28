import { ListChecks, CheckCircle2, Clock, Timer, Percent } from 'lucide-react';
import { useLoad } from '../../hooks.js';
import { Spinner } from '../../components/ui.jsx';
import { StatCard, PageTitle } from '../../components/shared.jsx';
export default function Performance() {
  const { data: d } = useLoad('/officer/performance');
  if (!d) return <Spinner />;
  return (<><PageTitle>Department Performance</PageTitle><div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
    <StatCard icon={ListChecks} label="Total assigned" value={d.totalAssigned} /><StatCard icon={CheckCircle2} label="Total resolved" value={d.totalResolved} color="text-green-600" /><StatCard icon={Clock} label="Pending work" value={d.pending} color="text-orange-500" />
    <StatCard icon={Timer} label="Avg. resolution (hours)" value={d.avgResolutionHours ?? 'N/A'} color="text-teal" /><StatCard icon={Percent} label="Resolution rate" value={`${d.resolutionPercentage}%`} color="text-indigo-600" /></div></>);
}
