import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Factory,
  Leaf,
  Loader2,
  ShieldCheck,
  Truck,
  X
} from 'lucide-react';
import RoleContractDashboard from '../../components/RoleContractDashboard';
import KudLogistikPanel from '../../components/KudLogistikPanel';

const initialForm = {
  kopdes_id: '',
  kuota_ton: '30',
  dp_amount_rp: '32435000',
  luas_inti_ha: '5.5',
  luas_buffer_ha: '1.5'
};

function getAuthConfig() {
  const token = localStorage.getItem('token') || localStorage.getItem('token_agrocelebes');
  return {
    withCredentials: true,
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {})
  };
}

export default function PabrikDashboard() {
  const [activeTab, setActiveTab] = useState('contracts');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [kopdesOptions, setKopdesOptions] = useState([]);
  const [supplySummary, setSupplySummary] = useState(null);
  const [supplyContracts, setSupplyContracts] = useState([]);
  const [isLoadingSupply, setIsLoadingSupply] = useState(false);

  useEffect(() => {
    if (activeTab !== 'supply') return undefined;
    let active = true;
    setIsLoadingSupply(true);
    Promise.all([
      axios.get(`${import.meta.env.VITE_API_URL}/user/klaster/summary`, getAuthConfig()),
      axios.get(`${import.meta.env.VITE_API_URL}/contracts`, getAuthConfig())
    ]).then(([summaryResponse, contractsResponse]) => {
      if (!active) return;
      setSupplySummary(summaryResponse.data);
      setSupplyContracts(Array.isArray(contractsResponse.data) ? contractsResponse.data : []);
    }).catch(error => {
      if (active) toast.error(error.response?.data?.pesan || 'Gagal memuat intelijen pasokan.');
    }).finally(() => {
      if (active) setIsLoadingSupply(false);
    });
    return () => { active = false; };
  }, [activeTab, refreshKey]);

  const openCreateForm = async () => {
    setShowCreateForm(true);
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/user/kopdes-list`, getAuthConfig());
      setKopdesOptions(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal memuat daftar Kopdes.');
    }
  };

  const handleCreateContract = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/contracts`, {
        kopdes_id: form.kopdes_id.trim(),
        kuota_ton: Number(form.kuota_ton),
        dp_amount_rp: Number(form.dp_amount_rp),
        luas_inti_ha: Number(form.luas_inti_ha),
        luas_buffer_ha: Number(form.luas_buffer_ha)
      }, getAuthConfig());
      toast.success('Kontrak maju berhasil dibuat.');
      setForm(initialForm);
      setShowCreateForm(false);
      setRefreshKey((key) => key + 1);
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal membuat kontrak maju.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateForm = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  return (
    <div className="flex min-h-screen w-full flex-col animate-fade-in bg-slate-50/50 pb-10 font-sans">
      <header className="sticky top-0 z-20 w-full border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-center gap-4 text-indigo-900">
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-3 text-indigo-600">
              <Factory size={28} />
            </div>
            <div>
              <h1 className="text-xl font-black leading-tight md:text-2xl">Dashboard Offtaker (Pabrik)</h1>
              <p className="mt-1 flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-gray-500">
                <ShieldCheck size={14} className="text-emerald-500" /> Kontrak bilateral dan pasokan
              </p>
            </div>
          </div>

          <nav className="flex w-full overflow-x-auto rounded-xl bg-slate-100 p-1.5 sm:max-w-2xl">
            <TabButton active={activeTab === 'contracts'} onClick={() => setActiveTab('contracts')}>
              <Leaf size={16} /> Kontrak Maju
            </TabButton>
            <TabButton active={activeTab === 'inbound'} onClick={() => setActiveTab('inbound')}>
              <Truck size={16} /> Inbound Logistik
            </TabButton>
            <TabButton active={activeTab === 'supply'} onClick={() => setActiveTab('supply')}>
              <BarChart3 size={16} /> Intelijen Pasokan
            </TabButton>
            <TabButton active={activeTab === 'inventory'} onClick={() => setActiveTab('inventory')}>
              <Activity size={16} /> Kapasitas Silo
            </TabButton>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
        {activeTab === 'contracts' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-gray-900">Kontrak bilateral Kopdes–Pabrik</h2>
                <p className="mt-1 text-sm text-gray-500">Buat kontrak, alokasikan input, lalu selesaikan settlement setelah panen.</p>
              </div>
              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Buat Kontrak Maju
              </button>
            </div>
            <RoleContractDashboard role="pabrik" refreshKey={refreshKey} />
          </div>
        )}

        {activeTab === 'inbound' && <KudLogistikPanel role="pabrik" />}

        {activeTab === 'supply' && (
          <section className="flex flex-col gap-5">
            <header className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <BarChart3 className="text-indigo-600" size={24} />
                <div>
                  <h2 className="text-lg font-black text-gray-900">Intelijen Pasokan B2B</h2>
                  <p className="text-sm text-gray-500">{supplySummary?.metode_estimasi || 'Proyeksi sementara berbasis LYRI dan kuota kontrak.'}</p>
                </div>
              </div>
            </header>
            {isLoadingSupply ? (
              <div className="flex justify-center py-10"><Loader2 className="animate-spin text-indigo-600" /></div>
            ) : (
              <>
                <div className="grid gap-3 md:grid-cols-3">
                  {(supplySummary?.proyeksi_mingguan || []).map(week => (
                    <article key={week.minggu_panen} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-indigo-600"><CalendarDays size={14} /> Minggu {week.minggu_panen}</p>
                      <p className="mt-3 text-2xl font-black text-gray-900">{week.tonase_prediksi_lyri_ton} ton</p>
                      <p className="mt-1 text-xs text-gray-500">{week.jumlah_kontrak} kontrak · kepatuhan agronomi {week.kepatuhan_agronomi_pct}%</p>
                    </article>
                  ))}
                  {supplySummary?.proyeksi_mingguan?.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-sm text-gray-500 md:col-span-3">Belum ada kontrak aktif untuk proyeksi pasokan.</p>
                  )}
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  {(supplySummary?.kontrak || []).map(forecast => {
                    const contract = supplyContracts.find(item => item._id === forecast.contract_id);
                    return (
                      <article key={forecast.contract_id} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-black uppercase tracking-widest text-indigo-600">{forecast.nomor_kontrak}</p>
                            <h3 className="mt-1 font-bold text-gray-900">{forecast.komoditas}</h3>
                          </div>
                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700">{contract?.status || forecast.status}</span>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-3">
                          <Metric label="Estimasi panen" value={new Date(forecast.estimasi_tanggal_panen).toLocaleDateString('id-ID')} />
                          <Metric label="Proyeksi tonase" value={`${forecast.tonase_prediksi_lyri_ton} ton`} />
                          <Metric label="Kepatuhan agronomi" value={`${forecast.kepatuhan_agronomi_pct}%`} />
                          <Metric label="Kuota kontrak" value={`${contract?.kuota_ton ?? '—'} ton`} />
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        )}

        {activeTab === 'inventory' && (
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <SiloCard title="Silo A - Jagung" fill="80%" amount="4.000 / 5.000 Ton Terisi" color="indigo" />
            <SiloCard title="Silo B - Gabah" fill="45%" amount="2.250 / 5.000 Ton Terisi" color="emerald" />
          </section>
        )}
      </main>

      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-contract-title"
            className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="create-contract-title" className="text-xl font-black text-gray-900">Buat Kontrak Maju</h2>
                <p className="mt-1 text-sm text-gray-500">Pilih Kopdes mitra dan isi parameter kontrak awal.</p>
              </div>
              <button type="button" onClick={() => setShowCreateForm(false)} aria-label="Tutup form" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateContract} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-gray-700 sm:col-span-2">
                Kopdes mitra
                <select required value={form.kopdes_id} onChange={updateForm('kopdes_id')} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-indigo-500">
                  <option value="">Pilih Kopdes</option>
                  {kopdesOptions.map(kopdes => <option key={kopdes._id} value={kopdes._id}>{kopdes.nama || kopdes.nama_perusahaan || kopdes._id}</option>)}
                </select>
              </label>
              <NumberField label="Kuota (ton)" min="0.01" value={form.kuota_ton} onChange={updateForm('kuota_ton')} />
              <NumberField label="DP (Rp)" min="1" value={form.dp_amount_rp} onChange={updateForm('dp_amount_rp')} />
              <NumberField label="Luas inti (ha)" min="0" step="0.01" value={form.luas_inti_ha} onChange={updateForm('luas_inti_ha')} />
              <NumberField label="Luas buffer (ha)" min="0" step="0.01" value={form.luas_buffer_ha} onChange={updateForm('luas_buffer_ha')} />
              <div className="mt-2 flex gap-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Buat Kontrak'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl bg-gray-50 p-3">
      <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">{label}</p>
      <p className="mt-1 text-sm font-bold text-gray-900">{value}</p>
    </div>
  );
}

function TabButton({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-bold transition-all ${active ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
    >
      {children}
    </button>
  );
}

function NumberField({ label, min, step = '1', value, onChange }) {
  return (
    <label className="text-xs font-bold text-gray-700">
      {label}
      <input
        type="number"
        required
        min={min}
        step={step}
        value={value}
        onChange={onChange}
        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-indigo-500"
      />
    </label>
  );
}

function SiloCard({ title, fill, amount, color }) {
  const colorStyles = color === 'emerald'
    ? { border: 'border-emerald-100', ring: 'border-emerald-100', fill: 'border-emerald-500' }
    : { border: 'border-indigo-100', ring: 'border-indigo-100', fill: 'border-indigo-600' };
  return (
    <article className={`flex flex-col items-center justify-center rounded-3xl border ${colorStyles.border} bg-white p-6 text-center shadow-sm`}>
      <div className={`relative mb-4 flex h-32 w-32 items-center justify-center rounded-full border-8 ${colorStyles.ring}`}>
        <div className={`absolute inset-0 rounded-full border-8 ${colorStyles.fill}`} style={{ clipPath: `polygon(0 0, 100% 0, 100% ${fill}, 0 ${fill})` }} />
        <span className="text-2xl font-black text-gray-800">{fill}</span>
      </div>
      <h3 className="text-lg font-bold text-gray-900">{title}</h3>
      <p className="mt-1 text-sm text-gray-500">{amount}</p>
    </article>
  );
}
