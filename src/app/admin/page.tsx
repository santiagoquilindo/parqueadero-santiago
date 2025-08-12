'use client';
import { useEffect, useMemo, useState } from 'react';

type TipoVehiculo = 'moto' | 'carro';
interface Recibo {
  id: string;
  placa: string;
  tipo: TipoVehiculo;
  horaEntrada: string;
  horaSalida?: string;
  valor?: number;
  estado: 'pendiente' | 'pagado';
}

function currency(v: number | undefined) {
  if (v == null) return '—';
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(v);
}

function inRange(dateISO: string, from?: string, to?: string) {
  const t = new Date(dateISO).getTime();
  if (from && t < new Date(from).getTime()) return false;
  if (to && t > new Date(to).getTime()) return false;
  return true;
}

export default function AdminPage() {
  const [recibos, setRecibos] = useState<Recibo[]>([]);
  const [desde, setDesde] = useState<string>('');
  const [hasta, setHasta] = useState<string>('');
  const [soloPagados, setSoloPagados] = useState(true);

  useEffect(() => {
    try {
      const r = localStorage.getItem('recibos');
      if (r) setRecibos(JSON.parse(r));
    } catch {}
  }, []);

  const filtrados = useMemo(() => {
    return recibos.filter(r => {
      const fechaBase = r.horaSalida ?? r.horaEntrada;
      const okFecha = inRange(fechaBase, desde || undefined, hasta || undefined);
      const okEstado = !soloPagados || r.estado === 'pagado';
      return okFecha && okEstado;
    });
  }, [recibos, desde, hasta, soloPagados]);

  const totales = useMemo(() => {
    let ingresos = 0;
    let motos = 0;
    let carros = 0;
    let pendientes = 0;
    for (const r of filtrados) {
      if (r.tipo === 'moto') motos++; else carros++;
      if (r.estado === 'pagado') ingresos += r.valor ?? 0;
      if (r.estado === 'pendiente') pendientes++;
    }
    return { ingresos, motos, carros, pendientes, registros: filtrados.length };
  }, [filtrados]);

  return (
    <main className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Panel Administrador</h1>
        <a className="btn" href="/">Volver</a>
      </header>

      <section className="card grid md:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm text-slate-400 mb-1">Desde</label>
          <input className="input w-full" type="datetime-local" value={desde} onChange={e => setDesde(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm text-slate-400 mb-1">Hasta</label>
          <input className="input w-full" type="datetime-local" value={hasta} onChange={e => setHasta(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <input id="pagados" type="checkbox" checked={soloPagados} onChange={e => setSoloPagados(e.target.checked)} />
          <label htmlFor="pagados">Mostrar solo pagados</label>
        </div>
        <button className="btn" onClick={() => { setDesde(''); setHasta(''); setSoloPagados(true); }}>Limpiar filtros</button>
      </section>

      <section className="grid md:grid-cols-4 gap-4">
        <div className="card">
          <div className="text-sm text-slate-400">Ingresos</div>
          <div className="text-3xl font-bold">{currency(totales.ingresos)}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Motos</div>
          <div className="text-3xl font-bold">{totales.motos}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Carros</div>
          <div className="text-3xl font-bold">{totales.carros}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Pendientes</div>
          <div className="text-3xl font-bold">{totales.pendientes}</div>
        </div>
      </section>

      <section className="card">
        <h2 className="text-lg font-semibold mb-3">Registros filtrados ({totales.registros})</h2>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Placa</th>
                <th>Tipo</th>
                <th>Entrada</th>
                <th>Salida</th>
                <th>Valor</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td className="font-semibold">{r.placa}</td>
                  <td className="capitalize">{r.tipo}</td>
                  <td>{new Date(r.horaEntrada).toLocaleString()}</td>
                  <td>{r.horaSalida ? new Date(r.horaSalida).toLocaleString() : '—'}</td>
                  <td>{currency(r.valor)}</td>
                  <td>{r.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
