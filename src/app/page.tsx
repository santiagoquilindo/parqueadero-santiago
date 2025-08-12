'use client';
import { useEffect, useMemo, useRef, useState } from 'react';

type TipoVehiculo = 'moto' | 'carro';

interface Recibo {
  id: string;
  placa: string;
  tipo: TipoVehiculo;
  horaEntrada: string; // ISO
  horaSalida?: string; // ISO
  valor?: number;
  estado: 'pendiente' | 'pagado';
}

const TARIFAS: Record<TipoVehiculo, number> = {
  moto: 2000,   // COP / hora
  carro: 3000,
};

const CAPACIDAD_PREDETERMINADA: Record<TipoVehiculo, number> = {
  moto: 20,
  carro: 10,
};

function currency(v: number | undefined) {
  if (v == null) return '—';
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(v);
}

function horasRedondeadas(entradaISO: string, salidaISO: string) {
  const entrada = new Date(entradaISO).getTime();
  const salida = new Date(salidaISO).getTime();
  const minutos = Math.max(0, Math.ceil((salida - entrada) / 60000));
  return Math.max(1, Math.ceil(minutos / 60)); // mínimo 1 hora
}

export default function Home() {
  const [recibos, setRecibos] = useState<Recibo[]>([]);
  const [placa, setPlaca] = useState('');
  const [tipo, setTipo] = useState<TipoVehiculo>('moto');
  const [capacidad, setCapacidad] = useState<Record<TipoVehiculo, number>>(CAPACIDAD_PREDETERMINADA);
  const [filtro, setFiltro] = useState<string>('');
  const [reciboActivo, setReciboActivo] = useState<Recibo | null>(null);
  const reciboRef = useRef<HTMLDivElement>(null);

  // Cargar desde localStorage
  useEffect(() => {
    try {
      const r = localStorage.getItem('recibos');
      const c = localStorage.getItem('capacidad');
      if (r) setRecibos(JSON.parse(r));
      if (c) setCapacidad(JSON.parse(c));
    } catch {}
  }, []);

  // Guardar cambios
  useEffect(() => {
    localStorage.setItem('recibos', JSON.stringify(recibos));
  }, [recibos]);

  useEffect(() => {
    localStorage.setItem('capacidad', JSON.stringify(capacidad));
  }, [capacidad]);

  const ocupados = useMemo(() => {
    const base: Record<TipoVehiculo, number> = { moto: 0, carro: 0 };
    for (const r of recibos) {
      if (r.estado === 'pendiente') base[r.tipo]++;
    }
    return base;
  }, [recibos]);

  const disponibles = useMemo(() => ({
    moto: Math.max(0, capacidad.moto - ocupados.moto),
    carro: Math.max(0, capacidad.carro - ocupados.carro),
  }), [capacidad, ocupados]);

  const totales = useMemo(() => {
    let ingresos = 0;
    let entradas = recibos.length;
    let salidas = 0;
    let motos = 0;
    let carros = 0;

    for (const r of recibos) {
      if (r.tipo === 'moto') motos++; else carros++;
      if (r.estado === 'pagado') {
        salidas++;
        ingresos += r.valor ?? 0;
      }
    }
    return { ingresos, entradas, salidas, motos, carros };
  }, [recibos]);

  function validarPlaca(p: string) {
    const norm = p.trim().toUpperCase();
    // Acepta ABC123 o ABC12D, y placas de moto antiguas; flexible pero controla duplicados
    const ok = /^[A-ZÑ]{3}[- ]?[0-9A-Z]{2,3}$/.test(norm);
    return { norm, ok };
  }

  function registrarEntrada() {
    const { norm, ok } = validarPlaca(placa);
    if (!ok) return alert('Placa inválida. Ej: ABC123 o ABC12D');

    if (disponibles[tipo] <= 0) return alert('No hay cupos disponibles para este tipo.');

    // Evitar duplicado con estado pendiente
    const yaDentro = recibos.some(r => r.placa === norm && r.estado === 'pendiente');
    if (yaDentro) return alert('Ese vehículo ya está dentro con estado pendiente.');

    const nuevo: Recibo = {
      id: crypto.randomUUID(),
      placa: norm,
      tipo,
      horaEntrada: new Date().toISOString(),
      estado: 'pendiente',
    };
    setRecibos([nuevo, ...recibos]);
    setPlaca('');
  }

  function registrarSalida(id: string) {
    const ahora = new Date().toISOString();
    setRecibos(prev => prev.map(r => {
      if (r.id !== id) return r;
      const horas = horasRedondeadas(r.horaEntrada, ahora);
      const valor = horas * TARIFAS[r.tipo];
      return { ...r, horaSalida: ahora, valor, estado: 'pagado' };
    }));
  }

  function imprimirTabla() {
    window.print();
  }

  function exportarCSV() {
    const headers = ['#','Placa','Tipo','Entrada','Salida','Horas','Valor','Estado'];
    const rows = recibos.map((r, idx) => {
      const salida = r.horaSalida ? new Date(r.horaSalida) : null;
      const entrada = new Date(r.horaEntrada);
      const horas = salida ? horasRedondeadas(r.horaEntrada, r.horaSalida!) : '';
      return [
        String(idx + 1),
        r.placa,
        r.tipo,
        entrada.toLocaleString(),
        salida ? salida.toLocaleString() : '—',
        String(horas),
        r.valor != null ? String(r.valor) : '—',
        r.estado
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parkease_recibos_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function exportarPDFTicket(recibo: Recibo) {
    setReciboActivo(recibo);
    await new Promise(r => setTimeout(r, 100)); // deja renderizar el recibo oculto
    const el = reciboRef.current;
    if (!el) return;

    const html2pdf = (await import('html2pdf.js')).default;
    await html2pdf()
      .from(el)
      .set({
        filename: `ticket_${recibo.placa}_${new Date(recibo.horaEntrada).toLocaleDateString()}.pdf`,
        margin: 10,
        jsPDF: { unit: 'mm', format: 'a7', orientation: 'portrait' }
      })
      .save();
    setReciboActivo(null);
  }

  function resetearDatos() {
    if (!confirm('¿Seguro que deseas borrar todos los datos?')) return;
    setRecibos([]);
    localStorage.removeItem('recibos');
  }

  const filtrados = useMemo(() => {
    const q = filtro.trim().toUpperCase();
    if (!q) return recibos;
    return recibos.filter(r => r.placa.includes(q));
  }, [filtro, recibos]);

  return (
    <main className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">🚗 ParkEase — Control de Parqueadero</h1>
        <nav className="flex gap-2">
          <a className="btn" href="/admin">Administrador</a>
          <button className="btn" onClick={imprimirTabla}>Imprimir tabla</button>
          <button className="btn" onClick={exportarCSV}>Exportar CSV</button>
          <button className="btn btn-danger" onClick={resetearDatos}>Resetear</button>
        </nav>
      </header>

      <section className="grid md:grid-cols-4 gap-4">
        <div className="card">
          <div className="text-sm text-slate-400">Ingresos</div>
          <div className="text-3xl font-bold">{currency(totales.ingresos)}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Entradas</div>
          <div className="text-3xl font-bold">{totales.entradas}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Salidas</div>
          <div className="text-3xl font-bold">{totales.salidas}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Cupos
            <span className="ml-2 text-xs text-slate-500">(edita)</span>
          </div>
          <div className="mt-2 space-x-4">
            <label className="text-sm">Motos:</label>
            <input className="input w-16 text-center" type="number" min={0} value={capacidad.moto}
              onChange={(e) => setCapacidad({ ...capacidad, moto: Math.max(0, Number(e.target.value||0)) })} />
            <label className="ml-4 text-sm">Carros:</label>
            <input className="input w-16 text-center" type="number" min={0} value={capacidad.carro}
              onChange={(e) => setCapacidad({ ...capacidad, carro: Math.max(0, Number(e.target.value||0)) })} />
          </div>
          <div className="mt-3 text-sm text-slate-400">
            Disponibles — Motos: <b>{disponibles.moto}</b> · Carros: <b>{disponibles.carro}</b>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="grid md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="block text-sm text-slate-400 mb-1">Placa</label>
            <input
              className="input w-full uppercase"
              placeholder="ABC123"
              value={placa}
              onChange={e => setPlaca(e.target.value.toUpperCase())}
            />
          </div>
          <div>
            <label className="block text-sm text-slate-400 mb-1">Tipo</label>
            <select className="input w-full" value={tipo} onChange={e => setTipo(e.target.value as TipoVehiculo)}>
              <option value="moto">Moto</option>
              <option value="carro">Carro</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-success w-full" onClick={registrarEntrada} disabled={disponibles[tipo] <= 0}>
              Registrar entrada
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Movimientos</h2>
          <input
            className="input w-60"
            placeholder="Buscar por placa…"
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
          />
        </div>

        <div id="tabla-recibos-conteo" className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Placa</th>
                <th>Tipo</th>
                <th>Entrada</th>
                <th>Salida</th>
                <th>Horas</th>
                <th>Valor</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((r, i) => {
                const hasSalida = !!r.horaSalida;
                const horas = hasSalida ? horasRedondeadas(r.horaEntrada, r.horaSalida!) : null;
                return (
                  <tr key={r.id}>
                    <td>{i + 1}</td>
                    <td className="font-semibold">{r.placa}</td>
                    <td className="capitalize">{r.tipo}</td>
                    <td>{new Date(r.horaEntrada).toLocaleString()}</td>
                    <td>{hasSalida ? new Date(r.horaSalida!).toLocaleString() : '—'}</td>
                    <td>{horas ?? '—'}</td>
                    <td>{currency(r.valor)}</td>
                    <td>
                      <span className={`badge ${r.estado === 'pagado' ? 'badge-paid' : 'badge-pending'}`}>
                        {r.estado}
                      </span>
                    </td>
                    <td className="space-x-2">
                      {r.estado === 'pendiente' ? (
                        <button className="btn btn-primary" onClick={() => registrarSalida(r.id)}>
                          Registrar salida
                        </button>
                      ) : (
                        <button className="btn" onClick={() => exportarPDFTicket(r)}>
                          Ticket PDF
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ticket oculto para PDF */}
      {reciboActivo && (
        <div className="absolute -left-[9999px] -top-[9999px]">
          <div ref={reciboRef} style={{ width: 250 }} className="p-4 bg-white text-black rounded">
            <h3 style={{ marginBottom: 6, fontWeight: 'bold' }}>ParkEase - Ticket</h3>
            <p><b>Placa:</b> {reciboActivo.placa}</p>
            <p><b>Tipo:</b> {reciboActivo.tipo}</p>
            <p><b>Entrada:</b> {new Date(reciboActivo.horaEntrada).toLocaleString()}</p>
            <p><b>Salida:</b> {reciboActivo.horaSalida ? new Date(reciboActivo.horaSalida).toLocaleString() : '—'}</p>
            <p><b>Valor:</b> {currency(reciboActivo.valor)}</p>
            <p><b>Estado:</b> {reciboActivo.estado}</p>
            <hr />
            <p style={{ fontSize: 12 }}>¡Gracias por preferirnos!</p>
          </div>
        </div>
      )}
    </main>
  );
}
