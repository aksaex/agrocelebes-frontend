import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { ShieldAlert, TrendingUp, Clock, CheckCircle2, FileText, Satellite } from 'lucide-react';
import PortofolioPetaniModal from '../../components/PortofolioPetaniModal';

export default function KudDashboard() {
  const [kontrakList, setKontrakList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [portofolioAktif, setPortofolioAktif] = useState(null);

  useEffect(() => {
    fetchKontrak();
  }, []);

  const fetchKontrak = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/escrow`, {
        withCredentials: true
      });
      setKontrakList(res.data);
    } catch (error) {
      console.error("Gagal mengambil data kontrak", error);
      toast.error("Gagal memuat data kontrak.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifikasi = async (escrowId, petaniData) => {
    if (!petaniData?._id) return toast.error("Petani tidak valid.");

    const toastId = toast.loading('Memulai pemindaian satelit ESA Sentinel-2...');
    try {
      // 1. Panggil GEE (Satelit)
      const satRes = await axios.post(
        `${import.meta.env.VITE_API_URL}/satellite/analisis/${petaniData._id}`, 
        {}, 
        { withCredentials: true }
      );

      const ndviRiil = satRes.data.ndvi;
      const jenisSatelit = satRes.data.satelit;
      const urlGambarBaru = satRes.data.gambar_sawah; 

      toast.success(`Scan ${jenisSatelit} Sukses! NDVI: ${ndviRiil}`, { id: toastId, duration: 4000 });

      // 2. Update status kontrak di backend
      const verifyRes = await axios.put(
        `${import.meta.env.VITE_API_URL}/escrow/${escrowId}/verify-land`, 
        {}, 
        { withCredentials: true }
      );

      // 3. Manual State Update Frontend (agar gambar langsung muncul)
      setKontrakList((prev) => prev.map((item) => {
        if (item._id !== escrowId) return item;

        const profilLama = item.petani_id?.profil_lahan || {};

        return {
          ...item,
          status: verifyRes.data?.status || 'verifikasi_lahan',
          petani_id: {
            ...item.petani_id,
            profil_lahan: {
              ...profilLama,
              ndvi_score: ndviRiil,
              gambar_sawah: urlGambarBaru
            }
          }
        };
      }));

    } catch (error) {
      const errMsg = error.response?.data?.pesan || "Terjadi kesalahan saat memindai lahan.";
      toast.error(errMsg, { id: toastId, duration: 5000 });
    }
  };

  const handleBukaPortofolio = (petaniData) => {
    const petaniId = typeof petaniData === 'object' ? petaniData?._id : petaniData;

    if (!petaniId || petaniId === 'undefined') {
      toast.error('Gagal: ID Petani tidak valid atau belum terhubung.');
      return;
    }

    setPortofolioAktif({
      id: petaniId,
      nama: typeof petaniData === 'object' ? petaniData?.nama : ''
    });
  };

  return (
    <div className="flex flex-col font-sans animate-fade-in pb-10 min-h-screen w-full bg-gray-50/50 p-4 sm:p-6 lg:p-8">
      
      {/* HEADER */}
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Manajemen Kontrak Pabrik</h2>
          <p className="text-sm text-gray-500">Otorisasi pencairan dana Escrow BPD berdasarkan data satelit.</p>
        </div>
        <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg">
          {kontrakList.length} Kontrak Aktif
        </span>
      </div>

      <div className="grid gap-6">
        {isLoading ? (
          <p className="text-center text-emerald-600 py-10 font-bold animate-pulse">Menarik data blockchain/escrow...</p>
        ) : kontrakList.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-gray-100 text-center shadow-sm">
            <FileText size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 font-bold">Belum ada pengajuan kontrak dari petani.</p>
          </div>
        ) : (
          kontrakList.map((item) => (
            <div key={item._id} className="bg-white p-5 md:p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col gap-4 hover:shadow-md transition">

              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
                
                {/* INFO KIRI */}
                <div className="w-full md:w-auto flex-1">
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md mb-3 inline-block border ${
                    item.status === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                    item.status === 'selesai' ? 'bg-gray-50 text-gray-600 border-gray-200' :
                    'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    Status: {item.status.replace('_', ' ')}
                  </span>
                  <h3 className="font-black text-lg md:text-xl text-gray-800 mb-1">{item.komoditas} - {item.tonase} Ton</h3>
                  <p className="text-sm text-gray-500 mb-2">Petani Pendaftar: <span className="font-semibold text-gray-700">{item.petani_id?.nama || 'Anonim'}</span></p>

                  <div className="mb-3 flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100 w-full max-w-sm">
                    <div className={`relative w-12 h-12 flex items-center justify-center rounded-full border-2 flex-shrink-0 ${
                      (item.petani_id?.profil_lahan?.luas_lahan_ha || 0.3) > 0.5 ? 'bg-green-100 border-green-500 text-green-700' : 'bg-blue-100 border-blue-500 text-blue-700'
                    }`}>
                      <span className="font-black text-sm">
                        {Math.round(Math.max(35, (item.petani_id?.profil_lahan?.luas_lahan_ha || 0.3) * 60 + 30))}
                      </span>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Space-Verified Credit</p>
                      <p className="text-xs font-semibold text-gray-700">
                        {(item.petani_id?.profil_lahan?.luas_lahan_ha || 0.3) > 0.5 ? 'Layak Pendanaan Mandiri' : 'Layak (Penjaminan Kolektif KUD)'}
                      </p>
                    </div>
                  </div>

                  {/* 🌟 KALKULATOR FINANSIAL & ASURANSI JASINDO */}
                  <div className="mt-3 p-4 bg-gray-50 border border-gray-200 rounded-xl w-full max-w-sm">
                    <h4 className="text-[10px] font-bold text-gray-500 mb-2 uppercase tracking-wider border-b border-gray-200 pb-2">Kalkulasi Finansial (Estimasi)</h4>
                    
                    <div className="flex justify-between text-xs sm:text-sm mb-1.5 text-gray-600">
                      <span>Pendapatan Kotor (Gross):</span>
                      <span className="font-semibold">Rp {item.nilai_kontrak?.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between text-xs sm:text-sm mb-1.5 text-red-600">
                      <span>Biaya Saprotan (Estimasi 30%):</span>
                      <span className="font-semibold">- Rp {((item.nilai_kontrak || 0) * 0.3).toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between text-xs sm:text-sm mb-1.5 border-t border-gray-200 pt-1.5 text-gray-600">
                      <span>Gross Margin:</span>
                      <span className="font-semibold">Rp {((item.nilai_kontrak || 0) * 0.7).toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between text-xs sm:text-sm mb-1.5 text-orange-600">
                      <span>Platform Fee (1.5%):</span>
                      <span className="font-semibold">- Rp {((item.nilai_kontrak || 0) * 0.7 * 0.015).toLocaleString('id-ID')}</span>
                    </div>
                    
                    <div className="flex justify-between text-sm sm:text-base border-t border-emerald-200 pt-2 mt-2 font-black text-emerald-700">
                      <span>Penerimaan Bersih Petani:</span>
                      <span>Rp {((item.nilai_kontrak || 0) * 0.7 * 0.985).toLocaleString('id-ID')}</span>
                    </div>

                    {/* CHECKBOX JASINDO */}
                    <div className="mt-4 pt-3 border-t border-gray-200">
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input type="checkbox" defaultChecked className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500" />
                        <span className="text-[11px] text-gray-600 font-medium leading-tight">
                          <strong className="text-emerald-700 block mb-0.5">Proteksi AUTP Jasindo Aktif.</strong> 
                          Risiko gagal panen & inakurasi satelit (11%) ditanggung penuh oleh asuransi.
                        </span>
                      </label>
                    </div>
                  </div>

                </div>

                {/* TOMBOL KANAN */}
                <div className="flex-shrink-0 w-full md:w-auto mt-4 md:mt-0 flex flex-col gap-2">
                  {item.status === 'pending' ? (
                    <button onClick={() => handleVerifikasi(item._id, item.petani_id)} className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20">
                      <Satellite size={18} /> Verifikasi Satelit
                    </button>
                  ) : item.status === 'verifikasi_lahan' ? (
                    <div className="w-full md:w-auto flex items-center justify-center gap-2 text-yellow-600 font-bold text-sm bg-yellow-50 px-5 py-3 rounded-xl border border-yellow-200">
                      <Clock size={18} /> Menunggu DP Pabrik
                    </div>
                  ) : (
                    <div className="w-full md:w-auto flex items-center justify-center gap-2 text-emerald-600 font-bold text-sm bg-emerald-50 px-5 py-3 rounded-xl border border-emerald-100">
                      <CheckCircle2 size={18} /> Dana Tervalidasi
                    </div>
                  )}

                  {/* 🌟 TOMBOL PORTOFOLIO RISIKO */}
                  <button onClick={() => handleBukaPortofolio(item.petani_id)} className="w-full md:w-auto border border-emerald-200 text-emerald-700 hover:bg-emerald-50 px-5 py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2">
                    <TrendingUp size={18} /> Lihat Portofolio Risiko
                  </button>
                </div>

              </div>

              {/* GAMBAR SATELIT (Hanya muncul jika sudah diverifikasi) */}
              {item.petani_id?.profil_lahan?.gambar_sawah && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Citra Satelit Sentinel-2 Terkini</p>
                  <img 
                    src={item.petani_id.profil_lahan.gambar_sawah} 
                    alt="Sawah Petani" 
                    className="w-full h-48 object-cover rounded-xl border border-gray-200"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Koordinat: {item.petani_id.koordinat_lokasi?.lat}, {item.petani_id.koordinat_lokasi?.lng}</p>
                </div>
              )}

            </div>
          ))
        )}
      </div>

      {/* RENDER MODAL PORTOFOLIO */}
      {portofolioAktif && (
        <PortofolioPetaniModal 
          isOpen={!!portofolioAktif} 
          petaniId={portofolioAktif.id} 
          onClose={() => setPortofolioAktif(null)} 
        />
      )}
      
    </div>
  );
}