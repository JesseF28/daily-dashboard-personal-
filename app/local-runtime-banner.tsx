'use client';
import { Monitor, Link2 } from 'lucide-react';

export default function LocalRuntimeBanner({onConnections}:{onConnections:()=>void}) {
  return <section className="local-runtime-banner" aria-label="Local app status">
    <Monitor size={16}/><div><strong>Local workspace</strong>
    <p>Uses saved and imported data. Live account sync needs an independent connection.</p></div>
    <button className="button secondary" onClick={onConnections}><Link2 size={16}/>Connections</button>
  </section>;
}
