import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { onValue, ref } from 'firebase/database';
import { db } from '../firebase';
import type { PropertyRecord } from '../utils/gisUtils';
import type { Tab } from '../services/access';

const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

export const GisOverview: React.FC<{ townKey: string; wards: any[]; records: PropertyRecord[]; onOpen: (t: Tab) => void }> = ({ townKey, wards, records, onOpen }) => {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const dots = useRef(L.layerGroup());
  const [due, setDue] = useState<Record<string, number>>({});
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<PropertyRecord | null>(null);

  useEffect(() => onValue(ref(db, `ledger/${townKey}`), (s) => {
    const out: Record<string, number> = {};
    for (const [key, es] of Object.entries<any>(s.val() || {})) {
      const bits = key.split('~');
      const pid = bits.length > 1 ? bits[1] : key;
      const dead = new Set(Object.values<any>(es).filter((e) => e.type === 'reversal').map((e) => e.reverses));
      for (const [id, e] of Object.entries<any>(es)) {
        if (dead.has(id) || e.type === 'reversal') continue;
        out[pid] = (out[pid] || 0) + (e.type === 'payment' || e.type === 'rebate' ? -1 : 1) * (e.amount || 0);
      }
    }
    setDue(out);
  }), [townKey]);

  useEffect(() => {
    const m = L.map(box.current!, { preferCanvas: true });
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Imagery © Esri', maxZoom: 19 }).addTo(m);
    const edge = L.featureGroup(wards.map((w: any) => L.polygon(w.rings.map((r: any) => r.map((p: number[]) => [p[1], p[0]])), { color: '#fff', weight: 2, fill: false, interactive: false }))).addTo(m);
    if (wards.length) m.fitBounds(edge.getBounds());
    else m.setView([31.8, 77.2], 8); // no boundaries yet: show Himachal
    dots.current.addTo(m);
    map.current = m;
    return () => { m.remove(); };
  }, []);

  const shown = useMemo(() => records.filter((p) => `${p.id} ${p.hno} ${p.owner}`.toLowerCase().includes(q.toLowerCase())), [records, q]);

  useEffect(() => {
    dots.current.clearLayers();
    shown.forEach((p) => {
      if (!Number(p.lat) || !Number(p.lng)) return;
      L.circleMarker([Number(p.lat), Number(p.lng)], { radius: 4, weight: 1, fillOpacity: 0.8, color: due[p.id] > 0 ? '#f59e0b' : '#2563eb' }).on('click', () => setPick(p)).addTo(dots.current);
    });
  }, [shown, due]);

  const open = (p: PropertyRecord) => { setPick(p); map.current?.setView([Number(p.lat), Number(p.lng)], 18); };
  const owing = records.filter((p) => due[p.id] > 0).length;
  const card = 'rounded-xl border border-slate-200 bg-white p-3';

  return (
    <section className="space-y-3 mb-6">
      <div className="flex flex-wrap gap-3">
        <div className={card}><b className="block text-xl">{records.length.toLocaleString('en-IN')}</b>Properties</div>
        <div className={card}><b className={`block text-xl ${owing ? 'text-amber-700 blink' : ''}`}>{owing}</b>With dues</div>
        <div className={card}><b className="block text-xl">{inr(records.reduce((n, p) => n + (due[p.id] || 0), 0))}</b>Net dues, all heads</div>
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div ref={box} className="h-[60vh] rounded-xl border border-slate-200 z-0" aria-label="Property map" />
        <div className={`${card} h-[60vh] overflow-auto`}>
          <input className="w-full border rounded-lg px-3 py-2 mb-2" placeholder="ID, house no. or owner" aria-label="Search properties" value={q} onChange={(e) => setQ(e.target.value)} />
          {pick && (
            <div className="border-2 border-blue-900 rounded-lg p-2 mb-2">
              <b>{pick.owner}</b>
              <div>{pick.id}, house {pick.hno}, ward {pick.ward}</div>
              <div>{pick.use}. Dues {inr(due[pick.id] || 0)}</div>
              <div className="flex gap-3 font-bold underline">
                <button type="button" onClick={() => onOpen('records')}>Records</button>
                <button type="button" onClick={() => onOpen('dues')}>Dues</button>
                <button type="button" onClick={() => onOpen('collection')}>Collect</button>
              </div>
            </div>
          )}
          {shown.slice(0, 50).map((p) => (
            <button key={p.id} type="button" onClick={() => open(p)} className="block w-full text-left border-b py-1">{p.hno} {p.owner}</button>
          ))}
        </div>
      </div>
    </section>
  );
};
