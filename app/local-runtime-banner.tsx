'use client';
import { Monitor, Link2 } from 'lucide-react';

export default function LocalRuntimeBanner({onConnections}:{onConnections:()=>void}) {
  return <section className="local-runtime-banner" aria-label="Local app status">
    <Monitor size={21}/><div><strong>Running on your computer</strong>
    <p>Calendar, grades, drafts and study plans use your saved local data. AI works directly through the API. Live account sync and Google Calendar changes still need independent connections.</p></div>
    <button className="button secondary" onClick={onConnections}><Link2 size={15}/>Connection status</button>
  </section>;
}
