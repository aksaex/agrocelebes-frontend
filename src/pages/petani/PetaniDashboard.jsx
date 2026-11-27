import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  MapPin, WifiOff, CheckCircle, ShieldAlert, Coins, Layers, 
  RefreshCw, CloudSnow, RefreshCcw, CheckCircle2, Volume2 
} from 'lucide-react';
import toast from 'react-hot-toast';
import WeatherWidget from '../../components/WeatherWidget';
import { speakNotification } from '../../utils/voiceAssistant';
import { uploadImage } from '../../utils/uploadImage';
import {
  deleteSyncQueueEntry,
  getSyncQueue,
  putSyncQueueEntry
} from '../../utils/offlineDb';

export default function PetaniDashboard() {
  // --- STATE UTAMA ---
  const [profile, setProfile] = useState(null);
  const [escrowContract, setEscrowContract] = useState(null);
  const [inputAllocations, setInputAllocations] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- STATE INPUT GEOTAGGING ---
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  // --- STATE OFFLINE-FIRST (PWA) ---
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingGeotag, setPendingGeotag] = useState(null);
  const isSyncingRef = useRef(false);

  // --- STATE JURNAL TANI ---
  const [jurnalForm, setJurnalForm] = useState({ aktivitas: 'Pemupukan', catatan: '' });
  const [jurnalFoto, setJurnalFoto] = useState(null);
  const [isSubmittingJurnal, setIsSubmittingJurnal] = useState(false);

  // 🌟 LOGIKA BISNIS: Cek apakah ada kontrak aktif (belum selesai)
  const isKontrakAktif = escrowContract && escrowContract.status !== 'selesai';
  const isMusimBaru = escrowContract && escrowContract.status === 'selesai';

  // 🌟 KUNCI KEAMANAN
  const getAuthConfig = () => {
    const token = localStorage.getItem('token') || localStorage.getItem('token_agrocelebes'); 
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return {
      withCredentials: true,
      headers
    };
  };

  // 1. AMBIL DATA REALTIME DARI DATABASE
  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [profileRes, escrowRes, allocationRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL}/user/profile`, getAuthConfig()),
        axios.get(`${import.meta.env.VITE_API_URL}/escrow/petani-aktif`, getAuthConfig()),
        axios.get(`${import.meta.env.VITE_API_URL}/contracts/petani/my-allocations`, getAuthConfig())
      ]);
      setProfile(profileRes.data);
      setInputAllocations(Array.isArray(allocationRes.data) ? allocationRes.data : []);

      if (profileRes.data?.koordinat_lokasi?.lat && profileRes.data?.koordinat_lokasi?.lng) {
        setLatitude(profileRes.data.koordinat_lokasi.lat);
        setLongitude(profileRes.data.koordinat_lokasi.lng);
      }

      if (escrowRes.data?._id) {
        const jurnalRes = await axios.get(
          `${import.meta.env.VITE_API_URL}/escrow/${escrowRes.data._id}/jurnal`,
          getAuthConfig()
        );
        setEscrowContract({ ...escrowRes.data, jurnal_tani: jurnalRes.data });
      } else {
        setEscrowContract(escrowRes.data);
      }
    } catch (err) {
      console.error("Detail Error Sinkronisasi:", err);
      const pesanError = err.response?.data?.pesan || err.response?.data?.message || "Gagal terhubung ke server.";
      toast.error(`Gagal Sinkronisasi: ${pesanError}`);
    } finally {
      setLoading(false);
    }
  };

  // INIT & LISTENER JARINGAN
  useEffect(() => {
    fetchDashboardData();

    const loadPendingGeotag = async () => {
      try {
        let queue = await getSyncQueue();
        let pending = queue.find(entry => entry.queue_type === 'geotag');
        if (!pending) {
          const legacyData = JSON.parse(localStorage.getItem('agro_pending_geotag') || 'null');
          if (legacyData) {
            const idempotencyKey = crypto.randomUUID();
            pending = {
              idempotency_key: idempotencyKey,
              queue_type: 'geotag',
              payload: { ...legacyData, idempotency_key: idempotencyKey },
              created_at: new Date().toISOString()
            };
            await putSyncQueueEntry(pending);
            localStorage.removeItem('agro_pending_geotag');
          }
        }
        if (pending) {
          setPendingGeotag(pending);
          setLatitude(pending.payload.lat);
          setLongitude(pending.payload.lng);
        }
      } catch (error) {
        console.error('Gagal memuat antrean geotag IndexedDB:', error);
        toast.error('Gagal membuka penyimpanan offline pada perangkat.');
      }
    };
    loadPendingGeotag();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 2. AUTO-SYNC SAAT SINYAL KEMBALI
  useEffect(() => {
    if (isOnline && pendingGeotag && !isSyncingRef.current) {
      syncGeotagKeCloud(pendingGeotag.payload);
    }
  }, [isOnline, pendingGeotag]);

  // FUNGSI SINKRONISASI KE CLOUD
  const syncGeotagKeCloud = async (dataKoordinat) => {
    isSyncingRef.current = true;
    setIsSyncing(true);
    const tid = toast.loading('Menyinkronkan antrean data lahan ke satelit...');
    const idempotencyKey = dataKoordinat.idempotency_key || crypto.randomUUID();
    const queueEntry = {
      idempotency_key: idempotencyKey,
      queue_type: 'geotag',
      payload: {
        lat: Number(dataKoordinat.lat),
        lng: Number(dataKoordinat.lng),
        idempotency_key: idempotencyKey
      },
      created_at: new Date().toISOString()
    };

    try {
      await putSyncQueueEntry(queueEntry);
      setPendingGeotag(queueEntry);
      await axios.post(`${import.meta.env.VITE_API_URL}/user/geotag`, queueEntry.payload, getAuthConfig());

      await deleteSyncQueueEntry(idempotencyKey);
      setPendingGeotag(null);

      toast.success('Berhasil! Lahan Anda masuk antrean verifikasi satelit KUD.', { id: tid });
      speakNotification('Data lahan berhasil disinkronkan ke pusat. Lahan Anda masuk antrean verifikasi satelit.');
      fetchDashboardData(); 
    } catch (error) {
      console.error('Gagal menyinkronkan geotag:', error);
      toast.error('Gagal menyinkronkan data. Tersimpan pada antrean perangkat.', { id: tid });
      setPendingGeotag(queueEntry);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  };

  // 3. AMBIL GPS 1-KLIK (MENDUKUNG OFFLINE)
  const dapatkanLokasiGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Perangkat Anda tidak mendukung sensor GPS');
      speakNotification('Perangkat HP Anda tidak mendukung fitur sensor GPS.');
      return;
    }

    const tid = toast.loading('Mencari satelit GPS di area sawah...', { id: 'gps' });
    speakNotification('Mencari satelit GPS, mohon tunggu sebentar.');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        toast.dismiss(tid);
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        setLatitude(lat);
        setLongitude(lng);

        const dataBaru = {
          lat: parseFloat(lat),
          lng: parseFloat(lng),
          idempotency_key: crypto.randomUUID()
        };

        if (isOnline) {
          syncGeotagKeCloud(dataBaru);
        } else {
          // MODE OFFLINE: Simpan di HP dulu
          const queueEntry = {
            idempotency_key: dataBaru.idempotency_key,
            queue_type: 'geotag',
            payload: dataBaru,
            created_at: new Date().toISOString()
          };
          putSyncQueueEntry(queueEntry).then(() => setPendingGeotag(queueEntry)).catch(error => {
            console.error('Gagal menyimpan geotag offline:', error);
            toast.error('Gagal menyimpan lokasi offline.');
          });
          toast.success('Tersimpan di HP (Mode Offline). Menunggu sinyal...', { id: 'gps' });
          speakNotification('Tidak ada sinyal internet. Koordinat lahan disimpan sementara di HP. Sistem akan otomatis mengirim saat sinyal kembali.');
        }
      },
      () => {
        toast.error('Gagal mengunci satelit. Aktifkan Izin Lokasi HP Anda.', { id: 'gps' });
        speakNotification('Gagal mengunci posisi. Pastikan izin lokasi HP Anda sudah aktif.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // 4. SIMPAN MANUAL (DARI INPUTAN TEXT)
  const simpanPemetaanLahan = () => {
    if (!latitude || !longitude) {
      toast.error('Tentukan koordinat lahan terlebih dahulu.');
      return;
    }

    const dataBaru = {
      lat: parseFloat(latitude),
      lng: parseFloat(longitude),
      idempotency_key: crypto.randomUUID()
    };

    if (isOnline) {
      syncGeotagKeCloud(dataBaru);
    } else {
      const queueEntry = {
        idempotency_key: dataBaru.idempotency_key,
        queue_type: 'geotag',
        payload: dataBaru,
        created_at: new Date().toISOString()
      };
      putSyncQueueEntry(queueEntry).then(() => {
        setPendingGeotag(queueEntry);
        toast.success('Offline! Pemetaan lahan disimpan lokal di memori HP.');
        speakNotification('Disimpan lokal. Menunggu jaringan internet kembali normal.');
      }).catch(error => {
        console.error('Gagal menyimpan geotag offline:', error);
        toast.error('Gagal menyimpan lokasi offline.');
      });
    }
  };

  // 5. PENGAJUAN PINJAMAN AWAL
  const handleAjukanPinjaman = async () => {
    try {
      toast.loading('Memproses pengajuan ke KUD & Pabrik...', { id: 'loan' });
      await axios.post(`${import.meta.env.VITE_API_URL}/escrow/ajukan-pinjaman`, {}, getAuthConfig());
      toast.success('Pinjaman Awal Berhasil Diajukan! Menunggu Escrow didanai Pabrik.', { id: 'loan' });
      speakNotification('Pengajuan modal tanam Anda berhasil dikirim ke Koperasi. Menunggu verifikasi satelit dan pendanaan dari Pabrik.');
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      const pesanError = err.response?.data?.pesan || "Gagal mengajukan pinjaman.";
      toast.error(pesanError);
      speakNotification('Maaf, pengajuan pinjaman Anda gagal diproses sistem.');
    }
  };

  // 6. SIMPAN JURNAL TANI (GAP)
  const handleSimpanJurnal = async (e) => {
    e.preventDefault();
    if (!escrowContract?._id) return toast.error('Belum ada kontrak aktif.');
    
    setIsSubmittingJurnal(true);
    const tid = toast.loading('Menyimpan log aktivitas ke dalam blockchain...');
    try {
      const idempotencyKey = crypto.randomUUID();
      const fotoBukti = jurnalFoto ? await uploadImage(jurnalFoto) : undefined;
      await axios.post(`${import.meta.env.VITE_API_URL}/escrow/${escrowContract._id}/jurnal`, {
        ...jurnalForm,
        ...(fotoBukti ? { foto_bukti: fotoBukti } : {}),
        idempotency_key: idempotencyKey
      }, getAuthConfig());
      toast.success('Aktivitas berhasil dicatat dan dikunci!', { id: tid });
      setJurnalForm({ ...jurnalForm, catatan: '' });
      setJurnalFoto(null);
      fetchDashboardData(); // Refresh data untuk memunculkan jurnal terbaru
    } catch (error) {
      const message = error.response?.data?.pesan || error.message || 'Gagal menyimpan aktivitas harian.';
      toast.error(message, { id: tid });
    } finally {
      setIsSubmittingJurnal(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-gray-50">
        <RefreshCw className="animate-spin text-green-600 mb-2" size={32} />
        <p className="text-sm font-bold text-gray-500">Sinkronisasi Enkripsi Database...</p>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-4xl mx-auto flex flex-col gap-6 font-sans pb-12 animate-fade-in">

      {/* HEADER & INDIKATOR JARINGAN */}
      <div className="flex justify-between items-end border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">Dasbor Petani</h1>
          <p className="text-gray-500 text-sm">Validasi lahan Anda untuk akses KUR & Escrow B2B.</p>
        </div>
        <div className="text-right">
          {isOnline && !pendingGeotag ? (
            <span className="text-xs font-bold text-blue-600 flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-lg shadow-sm">
              <CloudSnow size={14}/> Online
            </span>
          ) : isOnline && pendingGeotag ? (
            <span className="text-xs font-bold text-amber-600 flex items-center gap-1 bg-amber-50 px-3 py-1.5 rounded-lg shadow-sm">
              <RefreshCcw size={14} className="animate-spin"/> Syncing...
            </span>
          ) : (
            <span className="text-xs font-bold text-red-600 flex items-center gap-1 bg-red-50 px-3 py-1.5 rounded-lg shadow-sm animate-pulse">
              <WifiOff size={14}/> Offline Mode
            </span>
          )}
        </div>
      </div>

      <WeatherWidget />

      {/* BLOCK 1: PEMETAAN LAHAN INTERAKTIF */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-4 text-green-800">
          <Layers size={22} />
          <h2 className="text-lg font-black tracking-tight">Space-Verified Geotagging</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Status Sertifikasi Lahan</span>
              <p className={`text-sm font-bold capitalize mt-1 flex items-center gap-1 ${profile?.profil_lahan?.status_lahan === 'terverifikasi' ? 'text-emerald-600' : 'text-amber-600'}`}>
                {profile?.profil_lahan?.status_lahan === 'terverifikasi' ? <CheckCircle2 size={16}/> : <ShieldAlert size={16} />}
                {profile?.profil_lahan?.status_lahan || 'Belum Terpetakan'}
              </p>
              <p className="text-xs text-gray-500 mt-2">Luas Lahan Terdaftar: <strong>{profile?.profil_lahan?.luas_lahan_ha || 0} Ha</strong></p>
              
              {profile?.lyri_terakhir?.skor_akhir !== undefined && (
                <div className="mt-3 bg-gradient-to-r from-emerald-50 to-green-50 p-3 rounded-xl border border-emerald-100 flex justify-between items-center animate-fade-in">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Land & Yield Readiness Index</span>
                    <p className="text-xs font-bold text-gray-700 mt-0.5">
                      Vegetasi {profile.lyri_terakhir.breakdown?.vegetasi ?? 50}
                      {' · '}Agroklimat {profile.lyri_terakhir.breakdown?.agroklimat ?? 50}
                      {' · '}Portofolio {profile.lyri_terakhir.breakdown?.portofolio ?? 50}
                    </p>
                  </div>
                  <div className="bg-white px-3 py-2 rounded-lg border border-emerald-200 shadow-sm flex items-center gap-2">
                    <span className="text-xl font-black text-emerald-700">{profile.lyri_terakhir.skor_akhir}</span>
                    <span className="text-[10px] text-gray-400 font-bold mt-1">/ 100</span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200/60">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Koordinat Saat Ini</span>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <input type="number" placeholder="Latitude" value={latitude} onChange={(e) => setLatitude(e.target.value)} className="bg-white border text-xs p-2 rounded-lg font-mono focus:outline-none focus:border-green-500" />
                <input type="number" placeholder="Longitude" value={longitude} onChange={(e) => setLongitude(e.target.value)} className="bg-white border text-xs p-2 rounded-lg font-mono focus:outline-none focus:border-green-500" />
              </div>
            </div>
          </div>

          {/* VIEWPORT PEMETAAN VISUAL TELEMETRI SATELIT */}
          <div className="bg-gray-900 text-gray-400 p-5 rounded-2xl font-mono text-xs flex flex-col justify-between relative overflow-hidden min-h-[160px]">
            <div className="absolute top-0 right-0 p-8 bg-green-500/10 rounded-full blur-2xl"></div>
            <div>
              <p className="text-emerald-400 font-bold">// SATELIT TELEMETRI KUD</p>
              <p className="mt-2 text-[11px] leading-relaxed">Luas Centroid Analisis: {profile?.profil_lahan?.luas_lahan_ha || 0} HA</p>
              <p className="text-[11px] leading-relaxed">Skor Risiko Cuaca BMKG: {profile?.profil_lahan?.cuaca_score ?? '1.0'}</p>
            </div>

            <div className={`mt-4 p-2.5 rounded-xl border text-[10px] ${pendingGeotag ? 'bg-amber-900/40 border-amber-800 text-amber-400 animate-pulse' : 'bg-black/40 border-gray-800'}`}>
              {pendingGeotag 
                ? '⚠️ TERSIMPAN LOKAL (OFFLINE). MENUNGGU SINYAL...' 
                : (latitude && longitude ? `📍 TARGET LOCKED: ${latitude}, ${longitude}` : '⚠️ PETA BELUM DIKUNCI')}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button 
            onClick={dapatkanLokasiGPS} 
            disabled={isSyncing || isKontrakAktif} 
            className="flex-1 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-800 py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
          >
            <MapPin size={16} className={isKontrakAktif ? "text-gray-400" : "text-green-600"} /> 
            {isKontrakAktif ? 'Terkunci (Kontrak Aktif)' : '1-Klik Kunci GPS (Offline)'}
          </button>

          <button 
            onClick={simpanPemetaanLahan} 
            disabled={isSyncing || isKontrakAktif} 
            className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
          >
            <CheckCircle size={16} /> Simpan & Sinkronisasi
          </button>
        </div>
      </div>

      {/* BLOCK 2: ALUR UTAMA PROPOSAL - PENGAJUAN PINJAMAN AWAL */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2 text-green-800">
            <Coins size={22} />
            <h2 className="text-lg font-black tracking-tight">Pinjaman Awal & Kontrak B2B</h2>
          </div>
          <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md border ${escrowContract?.status ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
            Status Escrow: {escrowContract?.status || 'Tidak Ada Kontrak'}
          </span>
        </div>

        {escrowContract ? (
          <div className="bg-gradient-to-r from-green-50/50 to-emerald-50/20 p-5 rounded-2xl border border-green-100/60 mb-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-left">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Komoditas Kontrak</span>
                <p className="text-sm font-bold text-gray-800 mt-0.5">{escrowContract.komoditas}</p>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Target Tonase</span>
                <p className="text-sm font-bold text-gray-800 mt-0.5">{escrowContract.tonase} Ton</p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Nilai Jaminan Kontrak</span>
                <p className="text-sm font-black text-green-700 mt-0.5">Rp {escrowContract.nilai_kontrak?.toLocaleString('id-ID')}</p>
              </div>
            </div>
            {escrowContract.virtual_account && (
              <div className="mt-3 text-xs bg-white/80 p-2 rounded-lg border border-gray-200 font-mono">
                <span className="text-gray-400">Virtual Account Jaminan:</span> <strong className="text-gray-700">{escrowContract.virtual_account}</strong>
              </div>
            )}
            <p className="text-[11px] text-gray-500 mt-4 pt-3 border-t border-dashed border-green-200">
              <strong>Catatan Sistem:</strong> {escrowContract.catatan || 'Menunggu pemenuhan siklus modal tanam oleh KUD.'}
            </p>
          </div>
        ) : (
          <div className="p-4 bg-gray-50 text-center rounded-2xl text-xs text-gray-500 mb-6">
            Lahan Anda belum diverifikasi satelit atau belum ada ikatan kontrak dari KUD.
          </div>
        )}

        {/* 🎙️ FITUR BARU: TOMBOL VOICE-FIRST */}
        <button 
          onClick={() => {
            let teksSuara = "";
            if (escrowContract?.status) {
              const formatStatus = escrowContract.status.replace('_', ' ');
              teksSuara = `Status kontrak Anda saat ini adalah ${formatStatus}. ${escrowContract.catatan || ''}`;
            } else if (profile?.profil_lahan?.status_lahan === 'terverifikasi') {
              teksSuara = "Selamat. Lahan Anda telah diverifikasi oleh satelit. Silakan tekan tombol hijau di bawah untuk mengajukan pinjaman awal modal tanam.";
            } else {
              teksSuara = "Lahan Anda belum diverifikasi. Silakan kunci posisi koordinat lahan terlebih dahulu pada panel di atas.";
            }
            speakNotification(teksSuara);
          }}
          className="mb-4 w-full bg-blue-50 text-blue-700 hover:bg-blue-100 py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border border-blue-200 transition"
        >
          <Volume2 size={20} /> Dengarkan Status Saya
        </button>

        {/* 🌟 TOMBOL PENGAJUAN DINAMIS (MENCEGAH PENGAJUAN GANDA & MUSIM TANAM BARU) */}
        {isKontrakAktif ? (
          <button 
            disabled
            className="w-full py-4 rounded-xl text-sm font-black tracking-wide flex items-center justify-center gap-2 bg-gray-200 text-gray-500 cursor-not-allowed shadow-inner"
          >
            <ShieldAlert size={18} />
            KONTRAK SEDANG BERJALAN (TIDAK BISA PENGAJUAN BARU)
          </button>
        ) : isMusimBaru ? (
          <button 
            onClick={handleAjukanPinjaman} 
            disabled={!latitude || !longitude} 
            className="w-full py-4 rounded-xl text-sm font-black tracking-wide flex items-center justify-center gap-2 transition shadow-md bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-95"
          >
            <RefreshCw size={18} />
            MULAI MUSIM TANAM BARU (AJUKAN PINJAMAN)
          </button>
        ) : (
          <button 
            onClick={handleAjukanPinjaman} 
            disabled={!latitude || !longitude} 
            className={`w-full py-4 rounded-xl text-sm font-black tracking-wide flex items-center justify-center gap-2 transition shadow-md ${
              (!latitude || !longitude)
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none' 
                : 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:opacity-95'
            }`}
          >
            <Coins size={18} />
            AJUKAN PINJAMAN AWAL MODAL TANAM
          </button>
        )}

        <p className="text-[10px] text-gray-500 mt-2 text-center">
          *Tombol terbuka setelah Anda mengunci GPS. KUD akan memverifikasi kelayakan via Satelit.
        </p>
      </div>

      {/* BLOCK 3: JURNAL TANI (TRACEABILITY) */}
      {escrowContract && escrowContract.status !== 'pending' && (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 animate-fade-in">
          <div className="flex items-center gap-2 mb-4 text-emerald-800">
            <CheckCircle size={22} />
            <h2 className="text-lg font-black tracking-tight">Buku Jurnal Tani (GAP)</h2>
          </div>
          <p className="text-xs text-gray-500 mb-5">
            Catat aktivitas lahan Anda di sini. Data ini akan menjadi portofolio yang diaudit oleh KUD dan Pabrik.
          </p>

          <form onSubmit={handleSimpanJurnal} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1.5 block">Jenis Aktivitas</label>
                <select 
                  value={jurnalForm.aktivitas}
                  onChange={(e) => setJurnalForm({...jurnalForm, aktivitas: e.target.value})}
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-800 focus:outline-emerald-500"
                >
                  <option value="Pemupukan">Pemupukan</option>
                  <option value="Penyemprotan Hama">Penyemprotan Hama</option>
                  <option value="Pengairan">Pengairan Irigasi</option>
                  <option value="Penyiangan Gulma">Penyiangan Gulma</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1.5 block">Detail/Catatan Tambahan</label>
                <input 
                  type="text" 
                  required
                  value={jurnalForm.catatan}
                  onChange={(e) => setJurnalForm({...jurnalForm, catatan: e.target.value})}
                  placeholder="Misal: Pakai pupuk Urea 50kg" 
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-800 focus:outline-emerald-500"
                />
              </div>
            </div>
            <label className="mb-4 block">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Foto bukti (opsional)</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setJurnalFoto(e.target.files?.[0] || null)}
                className="mt-1.5 block w-full text-sm text-gray-600"
              />
            </label>
            <button 
              type="submit" 
              disabled={isSubmittingJurnal}
              className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition disabled:opacity-50 text-sm shadow-sm"
            >
              Simpan ke Portofolio
            </button>
          </form>

          {/* DAFTAR RIWAYAT JURNAL */}
          <div className="space-y-3">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 pb-2">Riwayat Aktivitas Musim Ini</h3>
            {escrowContract.jurnal_tani?.length === 0 ? (
              <p className="text-xs text-gray-400 italic text-center py-4">Belum ada catatan aktivitas.</p>
            ) : (
              escrowContract.jurnal_tani?.slice().reverse().map((jurnal, idx) => (
                <div key={idx} className="flex items-start justify-between p-3 bg-white border border-gray-100 rounded-xl hover:shadow-sm transition">
                  <div>
                    <p className="text-sm font-bold text-gray-800">{jurnal.aktivitas}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{jurnal.catatan}</p>
                    <p className="text-[10px] text-gray-400 mt-1">{new Date(jurnal.tanggal).toLocaleString('id-ID')}</p>
                    {jurnal.foto_bukti && <a className="mt-2 inline-block text-xs font-bold text-emerald-700 underline" href={jurnal.foto_bukti} target="_blank" rel="noreferrer">Lihat foto bukti</a>}
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md border ${jurnal.diverifikasi_kud ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                    {jurnal.diverifikasi_kud ? 'Terverifikasi' : 'Menunggu KUD'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <section className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-gray-900">Alokasi Modal Input Saya</h2>
            <p className="mt-1 text-xs text-gray-500">Kuota saprotan dan talangan upah beserta status penyaluran fisiknya.</p>
          </div>
          <button
            type="button"
            onClick={() => speakNotification(inputAllocations.length
              ? inputAllocations.map(allocation => `${allocation.jenis.replace(/_/g, ' ')} senilai ${Number(allocation.jumlah_rp).toLocaleString('id-ID')} rupiah, status ${allocation.status}`).join('. ')
              : 'Belum ada alokasi modal input untuk Anda.')}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700"
          >
            <Volume2 size={15} /> Dengarkan
          </button>
        </div>
        {inputAllocations.length === 0 ? (
          <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">Belum ada alokasi modal input pada workspace Anda.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {inputAllocations.map(allocation => (
              <article key={allocation._id} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-emerald-700">{allocation.jenis.replace(/_/g, ' ')}</p>
                    <p className="mt-1 font-bold text-gray-900">{allocation.contract_id?.nomor_kontrak || 'Kontrak maju'}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${allocation.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : allocation.status === 'settled' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                    {allocation.status === 'delivered' ? 'Tersalurkan' : allocation.status === 'settled' ? 'Lunas' : 'Menunggu serah'}
                  </span>
                </div>
                <p className="mt-3 text-sm text-gray-600">
                  Rp {Number(allocation.jumlah_rp).toLocaleString('id-ID')}
                  {allocation.kuantitas_fisik ? ` · ${allocation.kuantitas_fisik} ${allocation.satuan}` : ''}
                </p>
                {allocation.delivery_note && <p className="mt-2 text-xs text-gray-500">{allocation.delivery_note}</p>}
              </article>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}