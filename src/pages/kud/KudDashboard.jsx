import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Map, FileText, PackageCheck, ShieldCheck, 
  CheckCircle2, Clock, Satellite, Leaf, TrendingUp, Truck, UserPlus, LocateFixed
} from 'lucide-react';

// 🌟 1. IMPORT KOMPONEN PETA DI SINI
import KudMapPanel from '../../components/KudMapPanel';
// 🌟 2. IMPORT MODAL PORTOFOLIO PETANI (Penilaian Risiko Kredit)
import PortofolioPetaniModal from '../../components/PortofolioPetaniModal';
import RoleContractDashboard from '../../components/RoleContractDashboard';
import BandingSubmissionModal from '../../components/BandingSubmissionModal';
import SaprotanDeliveryPanel from '../../components/SaprotanDeliveryPanel';
import KudLogistikPanel from '../../components/KudLogistikPanel';

export default function KudDashboard() {
  const [activeTab, setActiveTab] = useState('kontrak');
  const [kontrakList, setKontrakList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  // 🌟 State modal portofolio: { id, nama } petani yang sedang dinilai risikonya
  const [portofolioAktif, setPortofolioAktif] = useState(null);
  const [bandingEscrow, setBandingEscrow] = useState(null);
  const [clusterSummary, setClusterSummary] = useState({
    luas_inti_ha: 0,
    luas_buffer_ha: 0,
    rasio_buffer_persen: null,
    memenuhi_buffer_28: false
  });
  const [onboardingSaving, setOnboardingSaving] = useState(false);
  const [onboardingForm, setOnboardingForm] = useState({
    nama: '',
    email: '',
    no_hp: '',
    alamat: '',
    luas_lahan_ha: '',
    status_klaster: 'inti',
    lat: '',
    lng: '',
    lama_berusaha_tani: '0',
    explicit_consent: false
  });
  const [polygonText, setPolygonText] = useState('');
  const [harvestHistoryText, setHarvestHistoryText] = useState('[]');
  const [financialNotesText, setFinancialNotesText] = useState('[]');

  const fetchKontrak = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/escrow`, {
        withCredentials: true
      });
      setKontrakList(res.data);
    } catch {
      toast.error('Gagal mengambil data kontrak escrow.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchKontrak();
    fetchClusterSummary();
  }, []);

  const fetchClusterSummary = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/user/klaster/summary`, {
        withCredentials: true
      });
      setClusterSummary(response.data);
    } catch (error) {
      console.error('Gagal mengambil ringkasan klaster:', error);
    }
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Browser ini tidak mendukung pembacaan GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setOnboardingForm(current => ({
        ...current,
        lat: coords.latitude.toFixed(7),
        lng: coords.longitude.toFixed(7)
      })),
      () => toast.error('Lokasi GPS tidak dapat diakses. Periksa izin lokasi perangkat.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleOnboardFarmer = async (event) => {
    event.preventDefault();
    if (!onboardingForm.explicit_consent) {
      toast.error('Persetujuan eksplisit UU PDP wajib diberikan.');
      return;
    }

    let lahanPolygon;
    let riwayatPanen;
    let catatanKeuangan;
    try {
      lahanPolygon = polygonText.trim() ? JSON.parse(polygonText) : undefined;
      riwayatPanen = JSON.parse(harvestHistoryText);
      catatanKeuangan = JSON.parse(financialNotesText);
      if (!Array.isArray(riwayatPanen) || !Array.isArray(catatanKeuangan)) {
        throw new TypeError('Riwayat panen dan catatan keuangan harus berupa array JSON.');
      }
    } catch (error) {
      toast.error(`Format data portofolio/GeoJSON tidak valid: ${error.message}`);
      return;
    }

    const hasLat = onboardingForm.lat.trim() !== '';
    const hasLng = onboardingForm.lng.trim() !== '';
    if (hasLat !== hasLng) {
      toast.error('Latitude dan longitude harus diisi berpasangan.');
      return;
    }

    const payload = {
      nama: onboardingForm.nama,
      email: onboardingForm.email,
      no_hp: onboardingForm.no_hp,
      alamat: onboardingForm.alamat,
      luas_lahan_ha: Number(onboardingForm.luas_lahan_ha),
      status_klaster: onboardingForm.status_klaster,
      lama_berusaha_tani: Number(onboardingForm.lama_berusaha_tani),
      riwayat_panen: riwayatPanen,
      catatan_keuangan: catatanKeuangan,
      explicit_consent: { disetujui: true },
      ...(hasLat && hasLng ? {
        koordinat_lokasi: {
          lat: Number(onboardingForm.lat),
          lng: Number(onboardingForm.lng)
        }
      } : {}),
      ...(lahanPolygon ? { lahan_polygon: lahanPolygon } : {})
    };

    setOnboardingSaving(true);
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/user/kopdes/onboard-petani`,
        payload,
        { withCredentials: true }
      );
      toast.success('Petani terdaftar. Minta petani mengatur kata sandi melalui fitur Lupa Kata Sandi.');
      setOnboardingForm({
        nama: '',
        email: '',
        no_hp: '',
        alamat: '',
        luas_lahan_ha: '',
        status_klaster: 'inti',
        lat: '',
        lng: '',
        lama_berusaha_tani: '0',
        explicit_consent: false
      });
      setPolygonText('');
      setHarvestHistoryText('[]');
      setFinancialNotesText('[]');
      await fetchClusterSummary();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Onboarding petani gagal.');
    } finally {
      setOnboardingSaving(false);
    }
  };

  // 🛡️ PERBAIKAN: Ekstraksi ID Petani secara aman dari objek populasi
  const handleVerifikasi = async (escrowId, petaniData) => {
    const petaniId = typeof petaniData === 'object' ? petaniData?._id : petaniData;

    if (!petaniId || petaniId === 'undefined') {
      toast.error('Gagal: ID Petani tidak valid atau belum terhubung.');
      return;
    }

    const toastId = toast.loading('Menghubungkan ke Element84 Sentinel STAC...', { duration: 5000 });
    try {
      const satRes = await axios.post(`${import.meta.env.VITE_API_URL}/satellite/analisis/${petaniId}`, {}, {
        withCredentials: true
      });
      const ndviRiil = satRes.data.ndvi;
      const jenisSatelit = satRes.data.satelit;
      const urlGambarBaru = satRes.data.gambar_sawah; // URL Cloudinary hasil scan terbaru
      
      toast.success(`Analisis ${jenisSatelit} selesai. NDVI: ${ndviRiil}`, { id: toastId, duration: 4000 });

      const verifyRes = await axios.put(`${import.meta.env.VITE_API_URL}/escrow/${escrowId}/verify-land`, {}, {
        withCredentials: true
      });

      // 🌟 MANUAL STATE UPDATE: render NDVI & gambar Cloudinary baru tanpa menunggu GET /escrow.
      // Catatan: JANGAN spread verifyRes.data ke item, karena petani_id pada respons PUT belum di-populate.
      setKontrakList((prev) => prev.map((item) => {
        if (item._id !== escrowId) return item;

        const profilLama = item.petani_id?.profil_lahan || {};

        return {
          ...item,
          // Sinkronkan status terbaru dari backend (verify-land memindahkan status ke 'verifikasi_lahan')
          status: verifyRes.data?.status || 'verifikasi_lahan',
          petani_id: {
            ...item.petani_id,
            profil_lahan: {
              ...profilLama,
              ndvi_score: ndviRiil,
              ...(urlGambarBaru ? { gambar_sawah: urlGambarBaru } : {})
            }
          }
        };
      }));
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Satelit gagal memindai lahan.', { id: toastId });
    }
  };

  // 🌟 PORTOFOLIO RISIKO: buka modal, lalu modal yang memanggil API detail petani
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

  const enteredArea = Number(onboardingForm.luas_lahan_ha) || 0;
  const projectedCoreArea = clusterSummary.luas_inti_ha +
    (onboardingForm.status_klaster === 'inti' ? enteredArea : 0);
  const projectedBufferArea = clusterSummary.luas_buffer_ha +
    (onboardingForm.status_klaster === 'cadangan_buffer' ? enteredArea : 0);
  const projectedBufferRatio = projectedCoreArea > 0
    ? projectedBufferArea / projectedCoreArea * 100
    : null;

  return (
    <div className="flex flex-col font-sans animate-fade-in pb-10 min-h-screen w-full bg-gray-50/50">

      {/* HEADER STICKY */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-3 text-emerald-700 mb-4">
            <div className="p-2 bg-emerald-50 rounded-xl">
              <ShieldCheck size={24} />
            </div>
            <div>
               <h1 className="font-black text-xl md:text-2xl leading-tight text-gray-800">
                 Dashboard Koperasi (KUD)
               </h1>
               <p className="text-[10px] sm:text-xs text-gray-500 font-bold uppercase tracking-widest">
                 Pusat Kendali Manajemen Lahan & Kontrak B2B
               </p>
            </div>
          </div>

          {/* TAB NAVIGASI */}
          <div className="flex bg-gray-100 p-1.5 rounded-xl w-full overflow-x-auto">
            <button 
              onClick={() => setActiveTab('pemantauan')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all truncate px-2 ${activeTab === 'pemantauan' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Map size={16} /> <span className="truncate">Satelit NDVI</span>
            </button>
            <button 
              onClick={() => setActiveTab('kontrak')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all truncate px-2 ${activeTab === 'kontrak' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <FileText size={16} /> <span className="truncate">Escrow Pabrik</span>
            </button>
            <button 
              onClick={() => setActiveTab('saprotan')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all truncate px-2 ${activeTab === 'saprotan' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <PackageCheck size={16} /> <span className="truncate">Penyerahan Saprotan</span>
            </button>
            <button
              onClick={() => setActiveTab('kontrakMaju')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all truncate px-2 ${activeTab === 'kontrakMaju' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <FileText size={16} /> <span className="truncate">Kontrak Maju</span>
            </button>
            <button
              onClick={() => setActiveTab('logistik')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all truncate px-2 ${activeTab === 'logistik' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Truck size={16} /> <span className="truncate">Logistik</span>
            </button>
            <button
              onClick={() => setActiveTab('onboarding')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all truncate px-2 ${activeTab === 'onboarding' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <UserPlus size={16} /> <span className="truncate">Onboarding Klaster</span>
            </button>
          </div>
        </div>
      </div>

      {/* KONTEN UTAMA */}
      <div className="p-4 sm:p-6 lg:p-8 w-full max-w-7xl mx-auto flex-1">

        {/* TAB 1: PEMANTAUAN AI SATELIT */}
        {activeTab === 'pemantauan' && (
          <div className="animate-fade-in">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-800">Pemantauan Lahan Sentinel-2</h2>
              <p className="text-sm text-gray-500">Agregasi kesehatan lahan petani menggunakan sensor optik NDVI.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center">
                <Satellite size={48} className="text-blue-500 mb-4 opacity-50" />
                <h3 className="font-bold text-gray-800 text-lg">Indeks Vegetasi (NDVI)</h3>
                <p className="text-3xl font-black text-emerald-600 my-2">0.78 / 1.0</p>
                <p className="text-xs text-gray-500 bg-gray-50 px-3 py-1 rounded-full border border-gray-100">Status: Sangat Subur (Fase Vegetatif)</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center">
                <Leaf size={48} className="text-green-500 mb-4 opacity-50" />
                <h3 className="font-bold text-gray-800 text-lg">Contoh Skor LYRI V5</h3>
                <p className="text-3xl font-black text-emerald-600 my-2">85 / 100</p>
                <p className="text-xs text-gray-500 bg-gray-50 px-3 py-1 rounded-full border border-gray-100">Bobot 40% vegetasi · 30% agroklimat · 30% portofolio</p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KONTRAK ESCROW */}
        {activeTab === 'kontrak' && (
          <div className="animate-fade-in">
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
                    
                    {/* BAGIAN ATAS: INFORMASI & TOMBOL */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
                      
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

                        <div className="mt-2 p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl w-full max-w-sm">
                          <div className="flex justify-between text-xs sm:text-sm mb-1.5">
                            <span className="text-gray-500 font-medium">Nilai Kontrak (Dari Pabrik):</span>
                            <span className="font-bold text-gray-800">Rp {item.nilai_kontrak?.toLocaleString('id-ID')}</span>
                          </div>
                          <div className="flex justify-between text-xs sm:text-sm border-t border-emerald-100/50 pt-1.5">
                            <span className="text-emerald-700 font-bold">Biaya Layanan & Penjaminan Risiko (1.5%):</span>
                            <span className="font-black text-emerald-600">+ Rp {((item.nilai_kontrak || 0) * 0.015).toLocaleString('id-ID')}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex-shrink-0 w-full md:w-auto mt-4 md:mt-0 flex flex-col gap-2">
                        {item.status === 'pending' ? (
                          <button 
                            // 🛡️ PERBAIKAN: Melemparkan seluruh objek item.petani_id
                            onClick={() => handleVerifikasi(item._id, item.petani_id)}
                            className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20"
                          >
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

                        {/* 🌟 TOMBOL BARU: nilai risiko kredit petani (track record + arus kas) */}
                        <button
                          onClick={() => handleBukaPortofolio(item.petani_id)}
                          className="w-full md:w-auto border border-emerald-200 text-emerald-700 hover:bg-emerald-50 px-5 py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2"
                        >
                          <TrendingUp size={18} /> Lihat Portofolio Risiko
                        </button>
                        <button
                          onClick={() => setBandingEscrow(item)}
                          className="w-full md:w-auto border border-amber-200 text-amber-700 hover:bg-amber-50 px-5 py-3 rounded-xl font-bold text-sm transition"
                        >
                          Ajukan Banding Fisik
                        </button>
                      </div>
                    </div>

                    {/* 🌟 3. BAGIAN BAWAH: PETA SPASIAL INTEGRASI */}
                    {item.petani_id?.koordinat_lokasi && (
                      <div className="mt-2 pt-5 border-t border-gray-100 w-full animate-fade-in">
                        <p className="text-xs font-bold text-gray-500 mb-3 flex items-center gap-2">
                          <Map size={14} className="text-emerald-600" />
                          VALIDASI SPASIAL BBOX (SENTINEL-2) LOKASI PETANI
                        </p>
                        <div className="w-full rounded-xl overflow-hidden border border-gray-200 shadow-inner bg-gray-50">
                          <KudMapPanel 
                            koordinat={item.petani_id.koordinat_lokasi} 
                            namaPetani={item.petani_id.nama}
                            luasHa={item.tonase / 5} 
                            ndviScore={item.petani_id.profil_lahan?.ndvi_score || 0.78}
                            gambarSawah={item.petani_id.profil_lahan?.gambar_sawah} 
                          />
                        </div>
                      </div>
                    )}
                    
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'kontrakMaju' && (
          <RoleContractDashboard role="kud" />
        )}

        {activeTab === 'saprotan' && (
          <SaprotanDeliveryPanel />
        )}

        {activeTab === 'logistik' && (
          <KudLogistikPanel role="kud" />
        )}

        {activeTab === 'onboarding' && (
          <section className="animate-fade-in space-y-6">
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6">
                <h2 className="text-xl font-black text-gray-800">Onboarding Petani & Klaster</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Daftarkan petani gurem, simpan portofolio awal, dan catat persetujuan eksplisit UU PDP No. 27/2022.
                </p>
              </div>

              <form onSubmit={handleOnboardFarmer} className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-sm font-semibold text-gray-700">
                    Nama petani
                    <input
                      required
                      value={onboardingForm.nama}
                      onChange={event => setOnboardingForm(current => ({ ...current, nama: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                  <label className="text-sm font-semibold text-gray-700">
                    Email
                    <input
                      required
                      type="email"
                      value={onboardingForm.email}
                      onChange={event => setOnboardingForm(current => ({ ...current, email: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                  <label className="text-sm font-semibold text-gray-700">
                    Nomor HP
                    <input
                      required
                      value={onboardingForm.no_hp}
                      onChange={event => setOnboardingForm(current => ({ ...current, no_hp: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                  <label className="text-sm font-semibold text-gray-700">
                    Alamat
                    <input
                      value={onboardingForm.alamat}
                      onChange={event => setOnboardingForm(current => ({ ...current, alamat: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                  <label className="text-sm font-semibold text-gray-700">
                    Luas lahan (ha)
                    <input
                      required
                      min="0.01"
                      step="0.01"
                      type="number"
                      value={onboardingForm.luas_lahan_ha}
                      onChange={event => setOnboardingForm(current => ({ ...current, luas_lahan_ha: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                    <span className="mt-1 block text-xs font-normal text-gray-500">
                      Jika GeoJSON Polygon diisi, luas dihitung ulang dari geometri.
                    </span>
                  </label>
                  <label className="text-sm font-semibold text-gray-700">
                    Status klaster
                    <select
                      value={onboardingForm.status_klaster}
                      onChange={event => setOnboardingForm(current => ({ ...current, status_klaster: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal"
                    >
                      <option value="inti">Inti</option>
                      <option value="cadangan_buffer">Cadangan buffer</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold text-gray-700">
                    Lama berusaha tani (tahun)
                    <input
                      min="0"
                      step="1"
                      type="number"
                      value={onboardingForm.lama_berusaha_tani}
                      onChange={event => setOnboardingForm(current => ({ ...current, lama_berusaha_tani: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleCaptureLocation}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50"
                    >
                      <LocateFixed size={17} /> Ambil koordinat GPS perangkat
                    </button>
                  </div>
                  <label className="text-sm font-semibold text-gray-700">
                    Latitude
                    <input
                      type="number"
                      step="any"
                      value={onboardingForm.lat}
                      onChange={event => setOnboardingForm(current => ({ ...current, lat: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                  <label className="text-sm font-semibold text-gray-700">
                    Longitude
                    <input
                      type="number"
                      step="any"
                      value={onboardingForm.lng}
                      onChange={event => setOnboardingForm(current => ({ ...current, lng: event.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    />
                  </label>
                </div>

                <label className="block text-sm font-semibold text-gray-700">
                  GeoJSON Polygon lahan (opsional)
                  <textarea
                    rows={5}
                    value={polygonText}
                    onChange={event => setPolygonText(event.target.value)}
                    placeholder='{"type":"Polygon","coordinates":[[[119,-4],[119.001,-4],[119.001,-4.001],[119,-4.001],[119,-4]]]}'
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-xs font-normal"
                  />
                </label>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-sm font-semibold text-gray-700">
                    Riwayat panen awal (JSON array)
                    <textarea
                      rows={4}
                      value={harvestHistoryText}
                      onChange={event => setHarvestHistoryText(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-xs font-normal"
                    />
                  </label>
                  <label className="text-sm font-semibold text-gray-700">
                    Catatan keuangan awal (JSON array)
                    <textarea
                      rows={4}
                      value={financialNotesText}
                      onChange={event => setFinancialNotesText(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-xs font-normal"
                    />
                  </label>
                </div>

                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-bold text-blue-900">Volume Buffer 28% (estimasi setelah pendaftaran)</p>
                      <p className="text-sm text-blue-800">
                        Inti: {projectedCoreArea.toFixed(2)} ha · Buffer: {projectedBufferArea.toFixed(2)} ha · Rasio:{' '}
                        {projectedBufferRatio === null ? '—' : `${projectedBufferRatio.toFixed(2)}%`}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${
                      projectedBufferRatio !== null && projectedBufferRatio >= 28
                        ? 'bg-green-100 text-green-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {projectedBufferRatio !== null && projectedBufferRatio >= 28
                        ? 'Memenuhi target'
                        : 'Belum memenuhi 28%'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-blue-700">
                    Data tersimpan: inti {Number(clusterSummary.luas_inti_ha || 0).toFixed(2)} ha, buffer {Number(clusterSummary.luas_buffer_ha || 0).toFixed(2)} ha.
                  </p>
                </div>

                <label className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-gray-700">
                  <input
                    required
                    type="checkbox"
                    checked={onboardingForm.explicit_consent}
                    onChange={event => setOnboardingForm(current => ({ ...current, explicit_consent: event.target.checked }))}
                    className="mt-1 h-4 w-4 accent-emerald-600"
                  />
                  <span>
                    Saya telah menjelaskan penggunaan data identitas, GPS, poligon lahan, dan portofolio kepada petani serta memperoleh persetujuan eksplisit sesuai UU PDP No. 27/2022.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={onboardingSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <UserPlus size={18} />
                  {onboardingSaving ? 'Mendaftarkan...' : 'Daftarkan Petani'}
                </button>
              </form>
            </div>
          </section>
        )}

      </div>

      {/* 🌟 MODAL PORTOFOLIO PETANI (PENILAIAN RISIKO KREDIT) */}
      <PortofolioPetaniModal
        isOpen={!!portofolioAktif}
        petaniId={portofolioAktif?.id}
        namaAwal={portofolioAktif?.nama}
        onClose={() => setPortofolioAktif(null)}
      />
      {bandingEscrow && (
        <BandingSubmissionModal escrow={bandingEscrow} onClose={() => setBandingEscrow(null)} />
      )}
    </div>
  );
}