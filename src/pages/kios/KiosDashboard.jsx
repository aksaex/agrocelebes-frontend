import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { AlertCircle, Loader2, PackageCheck, RefreshCw, ShieldCheck, Store } from 'lucide-react';
import { uploadImage } from '../../utils/uploadImage';

const apiUrl = import.meta.env.VITE_API_URL;

const getAuthConfig = () => {
  const token = localStorage.getItem('token') || localStorage.getItem('token_agrocelebes');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  return {
    withCredentials: true,
    headers
  };
};

const allocationLabel = {
  saprotan_pupuk: 'Pupuk',
  saprotan_benih: 'Benih'
};

export default function KiosDashboard() {
  const [allocations, setAllocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [proofFile, setProofFile] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadPending = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${apiUrl}/kios/pending`, getAuthConfig());
      setAllocations(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal memuat alokasi input pending.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const openDeliveryForm = (allocationId) => {
    setSelectedId(allocationId);
    setProofFile(null);
    setDeliveryNote('');
  };

  const handleDeliver = async (event, allocationId) => {
    event.preventDefault();
    setBusyId(allocationId);
    try {
      if (!proofFile) {
        toast.error('Pilih foto bukti serah terlebih dahulu.');
        return;
      }
      const proofUrl = await uploadImage(proofFile);
      await axios.post(`${apiUrl}/kios/deliver`, {
        allocation_id: allocationId,
        delivery_proof_url: proofUrl,
        delivery_note: deliveryNote
      }, getAuthConfig());
      toast.success('Serah input berhasil dicatat.');
      setSelectedId(null);
      setProofFile(null);
      setDeliveryNote('');
      await loadPending();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal mencatat serah input.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col animate-fade-in bg-orange-50/30 pb-10 font-sans">
      <header className="sticky top-0 z-20 w-full border-b border-amber-200/60 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 text-amber-900">
            <div className="rounded-2xl border border-amber-200 bg-amber-100 p-3 text-amber-700">
              <Store size={28} />
            </div>
            <div>
              <h1 className="text-xl font-black leading-tight md:text-2xl">Dashboard Kios Tani</h1>
              <p className="mt-1 flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-gray-500">
                <ShieldCheck size={14} className="text-emerald-500" /> Kios Mitra Resmi KUD
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadPending}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <div className="mt-0.5 shrink-0 rounded-full bg-amber-500 p-1.5 text-white">
            <AlertCircle size={14} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-amber-900">Alokasi saprotan siap diserahkan</h2>
            <p className="mt-1 text-xs text-amber-700">
              Serahkan pupuk atau benih kepada petani, lalu unggah foto bukti serah dan keterangannya.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Loader2 size={40} className="mb-4 animate-spin text-emerald-600" />
            <p className="text-sm font-bold text-gray-500">Memuat alokasi input...</p>
          </div>
        ) : allocations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
            <PackageCheck size={44} className="mx-auto mb-4 text-gray-300" />
            <p className="font-bold text-gray-700">Tidak ada alokasi saprotan yang menunggu penyerahan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {allocations.map((allocation) => {
              const isSelected = selectedId === allocation._id;
              const isBusy = busyId === allocation._id;
              const contract = allocation.contract_id;
              const farmer = allocation.petani_id;

              return (
                <article key={allocation._id} className="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                        {allocationLabel[allocation.jenis] || allocation.jenis}
                      </p>
                      <h3 className="mt-1 text-lg font-black text-gray-900">
                        {contract?.nomor_kontrak || 'Kontrak maju'}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-gray-500">
                        Petani: {farmer?.nama || 'Petani'}
                      </p>
                    </div>
                    <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-amber-700">
                      Menunggu serah
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <InfoBox label="Alokasi" value={`Rp ${Number(allocation.jumlah_rp).toLocaleString('id-ID')}`} />
                    <InfoBox
                      label="Kuantitas fisik"
                      value={`${allocation.kuantitas_fisik ?? '-'} ${allocation.satuan}`}
                    />
                  </div>

                  {!isSelected ? (
                    <button
                      type="button"
                      onClick={() => openDeliveryForm(allocation._id)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
                    >
                      <PackageCheck size={17} /> Serahkan Pupuk
                    </button>
                  ) : (
                    <form onSubmit={(event) => handleDeliver(event, allocation._id)} className="flex flex-col gap-3 border-t border-gray-100 pt-4">
                      <label className="text-xs font-bold text-gray-700">
                        Foto bukti serah (kamera atau galeri)
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          required
                          onChange={(event) => setProofFile(event.target.files?.[0] || null)}
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-500"
                        />
                      </label>
                      <label className="text-xs font-bold text-gray-700">
                        Catatan
                        <textarea
                          value={deliveryNote}
                          onChange={(event) => setDeliveryNote(event.target.value)}
                          rows={2}
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal outline-none focus:border-emerald-500"
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedId(null)}
                          disabled={isBusy}
                          className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {isBusy ? 'Menyimpan...' : 'Konfirmasi Serah'}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

function InfoBox({ label, value }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
      <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">{label}</p>
      <p className="mt-1 truncate text-sm font-bold text-gray-800">{value}</p>
    </div>
  );
}
