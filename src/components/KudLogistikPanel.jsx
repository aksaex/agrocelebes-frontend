import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { ArrowRight, Loader2, MapPin, Plus, RefreshCw, Truck } from 'lucide-react';

const apiUrl = import.meta.env.VITE_API_URL;
const initialForm = {
  contract_id: '',
  nomor_surat_jalan: '',
  nama_supir: '',
  plat_kendaraan: '',
  koridor_rute: '',
  tarif_flat_per_ton: '',
  estimasi_tonase: ''
};

function authConfig() {
  const token = localStorage.getItem('token') || localStorage.getItem('token_agrocelebes');
  return {
    withCredentials: true,
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {})
  };
}

const statusLabel = {
  scheduled: 'Terjadwal',
  in_transit: 'Dalam perjalanan',
  delivered: 'Tiba di tujuan'
};

export default function KudLogistikPanel({ role = 'kud' }) {
  const [trips, setTrips] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tripResponse, contractResponse] = await Promise.all([
        axios.get(`${apiUrl}/logistics`, authConfig()),
        role === 'kud' ? axios.get(`${apiUrl}/contracts`, authConfig()) : Promise.resolve({ data: [] })
      ]);
      setTrips(Array.isArray(tripResponse.data) ? tripResponse.data : []);
      setContracts(Array.isArray(contractResponse.data) ? contractResponse.data : []);
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal memuat perjalanan logistik.');
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createTrip = async (event) => {
    event.preventDefault();
    setCreating(true);
    try {
      await axios.post(`${apiUrl}/logistics`, {
        ...form,
        tarif_flat_per_ton: Number(form.tarif_flat_per_ton),
        estimasi_tonase: Number(form.estimasi_tonase)
      }, authConfig());
      toast.success('Surat jalan digital berhasil dibuat.');
      setForm(initialForm);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal membuat surat jalan.');
    } finally {
      setCreating(false);
    }
  };

  const updateStatus = async (trip, status) => {
    setBusyId(trip._id);
    try {
      await axios.put(`${apiUrl}/logistics/${trip._id}/status`, { status }, authConfig());
      toast.success(status === 'delivered' ? 'Kedatangan muatan berhasil dicatat.' : 'Perjalanan berhasil diberangkatkan.');
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal memperbarui status perjalanan.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="flex w-full flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-blue-700">
            <Truck size={14} /> Surat Jalan Digital
          </div>
          <h2 className="text-xl font-black text-gray-900 sm:text-2xl">Logistik Panen Terkoordinasi</h2>
          <p className="mt-1 text-sm text-gray-500">Penjadwalan dan pelacakan pengiriman langsung antara Kopdes dan pabrik.</p>
        </div>
        <button type="button" onClick={loadData} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Muat ulang
        </button>
      </header>

      {role === 'kud' && (
        <form onSubmit={createTrip} className="grid grid-cols-1 gap-3 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm md:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-bold text-gray-700 lg:col-span-3">
            Kontrak yang dikirim
            <select required value={form.contract_id} onChange={event => setForm(current => ({ ...current, contract_id: event.target.value }))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal">
              <option value="">Pilih kontrak</option>
              {contracts.filter(contract => !['draft', 'cancelled'].includes(contract.status)).map(contract => (
                <option key={contract._id} value={contract._id}>{contract.nomor_kontrak} · {contract.komoditas} ({contract.status})</option>
              ))}
            </select>
          </label>
          <TextField label="Nomor surat jalan" required value={form.nomor_surat_jalan} onChange={value => setForm(current => ({ ...current, nomor_surat_jalan: value }))} />
          <TextField label="Nama supir" required value={form.nama_supir} onChange={value => setForm(current => ({ ...current, nama_supir: value }))} />
          <TextField label="Plat kendaraan" required value={form.plat_kendaraan} onChange={value => setForm(current => ({ ...current, plat_kendaraan: value }))} />
          <TextField label="Koridor/rute" required value={form.koridor_rute} onChange={value => setForm(current => ({ ...current, koridor_rute: value }))} />
          <NumberField label="Tarif flat (Rp/ton)" value={form.tarif_flat_per_ton} onChange={value => setForm(current => ({ ...current, tarif_flat_per_ton: value }))} />
          <NumberField label="Estimasi tonase" value={form.estimasi_tonase} onChange={value => setForm(current => ({ ...current, estimasi_tonase: value }))} />
          <button type="submit" disabled={creating || contracts.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 md:col-span-2 lg:col-span-3">
            {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Buat surat jalan
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12 text-blue-600"><Loader2 size={28} className="animate-spin" /></div>
      ) : trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm font-semibold text-gray-500">
          Belum ada perjalanan logistik tercatat.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {trips.map(trip => {
            const contract = trip.contract_id && typeof trip.contract_id === 'object' ? trip.contract_id : {};
            const nextStatus = trip.status === 'scheduled' ? 'in_transit' : trip.status === 'in_transit' ? 'delivered' : null;
            return (
              <article key={trip._id} className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-blue-600">{trip.nomor_surat_jalan}</p>
                    <h3 className="mt-1 text-lg font-black text-gray-900">{contract.nomor_kontrak || 'Kontrak panen'}</h3>
                    <p className="text-sm text-gray-500">{contract.komoditas || ''} · {trip.estimasi_tonase} ton</p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800">{statusLabel[trip.status] || trip.status}</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3 text-sm">
                  <MapPin size={16} className="shrink-0 text-blue-600" />
                  <span className="font-semibold text-gray-700">{trip.koridor_rute}</span>
                  <ArrowRight size={14} className="ml-auto shrink-0 text-gray-400" />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs text-gray-600">
                  <p><strong>Supir:</strong> {trip.nama_supir}</p>
                  <p><strong>Kendaraan:</strong> {trip.plat_kendaraan}</p>
                  <p><strong>Tarif:</strong> Rp {Number(trip.tarif_flat_per_ton).toLocaleString('id-ID')}/ton</p>
                  {trip.waktu_tiba && <p><strong>Tiba:</strong> {new Date(trip.waktu_tiba).toLocaleString('id-ID')}</p>}
                </div>
                {nextStatus && (
                  <button type="button" onClick={() => updateStatus(trip, nextStatus)} disabled={busyId === trip._id} className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-800 hover:bg-blue-100 disabled:opacity-50">
                    {busyId === trip._id ? 'Menyimpan...' : nextStatus === 'delivered' ? 'Catat Muatan Tiba' : 'Tandai Berangkat'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function TextField({ label, value, onChange, required }) {
  return (
    <label className="text-xs font-bold text-gray-700">
      {label}
      <input required={required} value={value} onChange={event => onChange(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal" />
    </label>
  );
}

function NumberField({ label, value, onChange }) {
  return (
    <label className="text-xs font-bold text-gray-700">
      {label}
      <input required type="number" min="0" step="0.01" value={value} onChange={event => onChange(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal" />
    </label>
  );
}
