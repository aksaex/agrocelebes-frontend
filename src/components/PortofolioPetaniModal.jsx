import React, { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  X, Sprout, History, Wallet, CheckCircle2, Clock,
  TrendingUp, Loader2, Calendar, BadgeCheck
} from 'lucide-react';

// =====================================================================
// KOMPONEN: PORTOFOLIO PETANI (Penilaian Risiko Kredit oleh KUD)
// Menampilkan 3 metrik utama:
//   1. Lama Bertani  -> pengalaman & track record petani
//   2. Tabel Riwayat Panen          -> musim, volume (ton), kualitas
//   3. Tabel Catatan Keuangan       -> transparansi arus kas / status kredit
// Data ditarik on-demand dari GET /api/user/petani/:id saat modal dibuka.
// =====================================================================

const formatRupiah = (angka) => `Rp ${Number(angka || 0).toLocaleString('id-ID')}`;

const formatTanggal = (nilai) => {
  if (!nilai) return '-';
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return '-';
  return tanggal.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const badgeKualitas = (kualitas) => {
  const teks = String(kualitas || '').toLowerCase();
  if (teks.includes('premium') || teks.includes('super') || teks.includes('unggul')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (teks.includes('medium') || teks.includes('sedang')) {
    return 'bg-blue-50 text-blue-700 border-blue-200';
  }
  if (teks.includes('rendah') || teks.includes('afkir')) {
    return 'bg-red-50 text-red-600 border-red-200';
  }
  return 'bg-gray-50 text-gray-600 border-gray-200';
};

export default function PortofolioPetaniModal({ isOpen, onClose, petaniId, namaAwal = '' }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [pesanError, setPesanError] = useState('');

  // Tarik data portofolio setiap kali modal dibuka untuk petani tertentu
  useEffect(() => {
    if (!isOpen || !petaniId) return undefined;

    let dibatalkan = false;

    const ambilPortofolio = async () => {
      setIsLoading(true);
      setPesanError('');
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/user/petani/${petaniId}`, {
          withCredentials: true
        });
        if (!dibatalkan) setData(res.data);
      } catch (err) {
        if (dibatalkan) return;
        const pesan = err.response?.data?.pesan || 'Gagal memuat portofolio petani.';
        setData(null);
        setPesanError(pesan);
        toast.error(pesan);
      } finally {
        if (!dibatalkan) setIsLoading(false);
      }
    };

    ambilPortofolio();

    return () => { dibatalkan = true; };
  }, [isOpen, petaniId]);

  // Bersihkan sisa data ketika modal ditutup
  useEffect(() => {
    if (!isOpen) {
      setData(null);
      setPesanError('');
      setIsLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const petani = data?.petani || null;
  const riwayatPanen = petani?.riwayat_panen || [];
  const catatanKeuangan = petani?.catatan_keuangan || [];

  const lamaBertani = Number(petani?.lama_berusaha_tani ?? 0);
  const totalVolume = riwayatPanen.reduce((total, item) => total + Number(item?.volume_ton || 0), 0);
  const totalLunas = catatanKeuangan
    .filter((item) => item?.status_lunas)
    .reduce((total, item) => total + Number(item?.nominal || 0), 0);
  const totalPiutang = catatanKeuangan
    .filter((item) => !item?.status_lunas)
    .reduce((total, item) => total + Number(item?.nominal || 0), 0);

  const namaPetani = petani?.nama || namaAwal || 'Petani';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 animate-fade-in">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white rounded-[2rem] shadow-2xl border border-gray-100 animate-scale-in">

        {/* HEADER GRADIENT */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-500 px-5 sm:px-8 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center flex-shrink-0">
                <Sprout size={24} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-100">
                  Portofolio &amp; Risiko Kredit
                </p>
                <h3 className="text-lg sm:text-xl font-black truncate">{namaPetani}</h3>
                <p className="text-[11px] sm:text-xs text-emerald-50/90 truncate">
                  {petani?.alamat || 'Alamat belum diatur'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              title="Tutup"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/25 transition flex-shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          {petani?.profil_lahan && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold bg-white/15 border border-white/25 px-2.5 py-1 rounded-lg">
                <BadgeCheck size={12} /> Lahan Terpetakan: {petani.profil_lahan.luas_lahan_ha || 0} Ha
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold bg-white/15 border border-white/25 px-2.5 py-1 rounded-lg">
                <Clock size={12} /> Status Lahan: {petani.profil_lahan.status_lahan || 'belum diverifikasi'}
              </span>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-8 space-y-6">

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-16 text-emerald-700">
              <Loader2 size={36} className="animate-spin mb-3" />
              <p className="text-sm font-bold">Menarik data portofolio petani...</p>
            </div>
          )}

          {!isLoading && pesanError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl p-5 text-center">
              {pesanError}
            </div>
          )}

          {!isLoading && !pesanError && petani && (
            <>
              {/* ============ METRIK 1: LAMA BERTANI ============ */}
              <section className="space-y-4">
                <div className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                      <Clock size={22} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Lama Bertani</p>
                      <p className="text-3xl font-black text-gray-800 leading-tight">
                        {lamaBertani} <span className="text-base font-bold text-gray-500">tahun</span>
                      </p>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 text-emerald-700 bg-white border border-emerald-100 rounded-xl px-3 py-2">
                    <TrendingUp size={16} />
                    <span className="text-[11px] font-bold">
                      {lamaBertani >= 5 ? 'Petani Berpengalaman' : 'Petani Muda / Pemula'}
                    </span>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Total Musim Panen</p>
                    <p className="text-2xl font-black text-gray-800">
                      {riwayatPanen.length} <span className="text-sm font-bold text-gray-500">musim</span>
                    </p>
                  </div>
                  <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Total Volume Panen</p>
                    <p className="text-2xl font-black text-gray-800">
                      {totalVolume.toLocaleString('id-ID')} <span className="text-sm font-bold text-gray-500">ton</span>
                    </p>
                  </div>
                  <div className={`border rounded-2xl p-4 ${totalPiutang > 0 ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'}`}>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Status Kredit</p>
                    <p className={`text-base font-black ${totalPiutang > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                      {totalPiutang > 0 ? 'Ada Tanggungan' : 'Lancar / Bersih'}
                    </p>
                  </div>
                </div>
              </section>

              {/* ============ METRIK 2: TABEL RIWAYAT PANEN ============ */}
              <section className="border border-gray-100 rounded-2xl overflow-hidden">
                <div className="flex items-center justify-between gap-3 bg-gray-50 px-5 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <History size={18} className="text-emerald-600" />
                    <h4 className="font-black text-gray-800 text-sm sm:text-base">Riwayat Panen</h4>
                  </div>
                  <span className="text-[10px] font-bold text-gray-500 bg-white border border-gray-200 px-2.5 py-1 rounded-lg">
                    {riwayatPanen.length} Musim Tercatat
                  </span>
                </div>

                {riwayatPanen.length === 0 ? (
                  <p className="text-center text-sm text-gray-400 font-semibold py-10">
                    Belum ada riwayat panen yang dicatat petani ini.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left">
                      <thead>
                        <tr className="text-[10px] uppercase tracking-widest text-gray-400 border-b border-gray-100">
                          <th className="px-5 py-3 font-bold">Musim</th>
                          <th className="px-5 py-3 font-bold">Volume Panen</th>
                          <th className="px-5 py-3 font-bold">Kualitas Gabah</th>
                        </tr>
                      </thead>
                      <tbody>
                        {riwayatPanen.map((item, index) => (
                          <tr
                            key={`${item.musim}-${index}`}
                            className="border-b border-gray-50 last:border-0 hover:bg-emerald-50/40 transition"
                          >
                            <td className="px-5 py-3 text-sm font-bold text-gray-700">{item.musim}</td>
                            <td className="px-5 py-3 text-sm font-black text-gray-800 whitespace-nowrap">
                              {Number(item.volume_ton || 0).toLocaleString('id-ID')}
                              <span className="text-xs font-semibold text-gray-500"> ton</span>
                            </td>
                            <td className="px-5 py-3">
                              <span className={`text-[10px] font-bold border px-2.5 py-1 rounded-lg ${badgeKualitas(item.kualitas)}`}>
                                {item.kualitas}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* ============ METRIK 3: TABEL CATATAN KEUANGAN (STATUS KREDIT) ============ */}
              <section className="border border-gray-100 rounded-2xl overflow-hidden">
                <div className="flex items-center justify-between gap-3 bg-gray-50 px-5 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <Wallet size={18} className="text-emerald-600" />
                    <h4 className="font-black text-gray-800 text-sm sm:text-base">Catatan Keuangan &amp; Status Kredit</h4>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border ${
                    totalPiutang > 0 ? 'bg-red-50 text-red-600 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    {totalPiutang > 0 ? 'Perlu Perhatian Kredit' : 'Kredit Lancar'}
                  </span>
                </div>

                {catatanKeuangan.length === 0 ? (
                  <p className="text-center text-sm text-gray-400 font-semibold py-10">
                    Belum ada catatan transaksi keuangan dari petani ini.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left">
                      <thead>
                        <tr className="text-[10px] uppercase tracking-widest text-gray-400 border-b border-gray-100">
                          <th className="px-5 py-3 font-bold">Tanggal</th>
                          <th className="px-5 py-3 font-bold">Jenis Transaksi</th>
                          <th className="px-5 py-3 font-bold">Nominal</th>
                          <th className="px-5 py-3 font-bold">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {catatanKeuangan.map((item, index) => (
                          <tr
                            key={`${item.jenis_transaksi}-${index}`}
                            className="border-b border-gray-50 last:border-0 hover:bg-emerald-50/40 transition"
                          >
                            <td className="px-5 py-3 text-xs font-semibold text-gray-500 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar size={12} /> {formatTanggal(item.tanggal)}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-sm font-bold text-gray-700">{item.jenis_transaksi}</td>
                            <td className="px-5 py-3 text-sm font-black text-gray-800 whitespace-nowrap">
                              {formatRupiah(item.nominal)}
                            </td>
                            <td className="px-5 py-3">
                              <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold border px-2.5 py-1 rounded-lg ${
                                item.status_lunas
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-red-50 text-red-600 border-red-200'
                              }`}>
                                {item.status_lunas ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                                {item.status_lunas ? 'Lunas' : 'Belum Lunas'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3 bg-gray-50 border-t border-gray-100 px-5 py-4">
                  <div className="flex items-center justify-between bg-white border border-emerald-100 rounded-xl px-4 py-3">
                    <span className="text-[11px] font-bold text-gray-500">Total Transaksi Lunas</span>
                    <span className="text-sm font-black text-emerald-700">{formatRupiah(totalLunas)}</span>
                  </div>
                  <div className="flex items-center justify-between bg-white border border-red-100 rounded-xl px-4 py-3">
                    <span className="text-[11px] font-bold text-gray-500">Total Belum Lunas (Piutang)</span>
                    <span className="text-sm font-black text-red-600">{formatRupiah(totalPiutang)}</span>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>

        {/* FOOTER */}
        <div className="sticky bottom-0 bg-white/95 backdrop-blur border-t border-gray-100 px-5 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[10px] font-semibold text-gray-400">
            Sumber: rekam jejak petani (catatan petani + verifikasi KUD) — dipakai KUD untuk mitigasi risiko gagal bayar.
          </p>
          <button
            onClick={onClose}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold text-sm transition shadow-md shadow-emerald-600/20"
          >
            Tutup Portofolio
          </button>
        </div>
      </div>
    </div>
  );
}

