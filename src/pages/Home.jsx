import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Leaf, 
  BrainCircuit, 
  Map, 
  ArrowRight, 
  Mail, 
  Phone, 
  Instagram, 
  Linkedin, 
  MapPin, 
  Users, 
  Zap, 
  ShieldCheck, 
  Menu, 
  X,
  Lock,
  Download,
  MoreVertical,
  Share,
  SquarePlus,
  CheckCircle2
} from 'lucide-react';

export default function Home() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [installGuideDevice, setInstallGuideDevice] = useState('android');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    const displayMode = window.matchMedia('(display-mode: standalone)');
    const detectInstalled = () => {
      setIsInstalled(displayMode.matches || window.navigator.standalone === true);
    };
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowInstallGuide(false);
    };

    detectInstalled();
    window.addEventListener('scroll', handleScroll);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    displayMode.addEventListener?.('change', detectInstalled);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      displayMode.removeEventListener?.('change', detectInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt && !isInstalled) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
          return;
        }
      } catch {
        setDeferredPrompt(null);
      }
    }

    const userAgent = window.navigator.userAgent;
    const isAppleMobile = /iPhone|iPad|iPod/.test(userAgent) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    setInstallGuideDevice(isInstalled ? 'installed' : isAppleMobile ? 'ios' : 'android');
    setShowInstallGuide(true);
  };

  // Data Anggota Tim Resmi Sesuai Proposal (PanenLinkT - Team ID: S0403)
  const teamMembers = [
    {
      name: "Muh. Aksa",
      role: "CEO, Field General & Full-Stack Engineer",
      school: "Strategi Komersial, Kontrak Maju Pabrik, Kemitraan Kopdes & Arsitektur PWA Offline-First / Ledger",
      image: "aksa.png",
      linkedin: "https://www.linkedin.com/in/muh-aksa/"
    },
    {
      name: "Aryaguna Nugraha Passulleri",
      role: "CTO, AI & Spatial Data Lead",
      school: "Pipeline Satelit Sentinel-1/2 Makro-Poligon, Pemodelan LYRI & Integritas Data Spasial",
      image: "arya.png",
      linkedin: "https://www.linkedin.com/in/aryaguna-nugraha-616879311/"
    }
  ];

  return (
    <div className="min-h-screen font-sans text-gray-800 bg-white overflow-x-hidden">
      
      {/* =========================================
          NAVBAR (Sticky & Berubah Warna saat Scroll)
          ========================================= */}
      <header className={`fixed top-0 w-full z-50 transition-all duration-300 ${isScrolled || isMobileMenuOpen ? 'bg-white/95 backdrop-blur-md shadow-sm py-3' : 'bg-transparent py-5'}`}>
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2 group">
            <img src="/logo.png" alt="Logo Agro Celebes" className="h-10 w-auto transform transition group-hover:scale-105" />
            <div className="flex flex-col">
              <span className={`text-xl font-extrabold tracking-tight leading-none ${isScrolled || isMobileMenuOpen ? 'text-gray-900' : 'text-white'}`}>
                Agro <span className='text-primary'>Celebes</span>
              </span>
             </div>
          </Link>

          {/* Navigasi Desktop */}
          <nav className="hidden md:flex items-center gap-8 font-semibold text-sm">
            <a href="#home" className={`${isScrolled ? 'text-gray-600 hover:text-primary' : 'text-gray-200 hover:text-white'} transition`}>Home</a>
            <a href="#about" className={`${isScrolled ? 'text-gray-600 hover:text-primary' : 'text-gray-200 hover:text-white'} transition`}>Who We Are</a>
            <a href="#features" className={`${isScrolled ? 'text-gray-600 hover:text-primary' : 'text-gray-200 hover:text-white'} transition`}>Features</a>
            <a href="#contact" className={`${isScrolled ? 'text-gray-600 hover:text-primary' : 'text-gray-200 hover:text-white'} transition`}>Contact</a>
          </nav>

          {/* Tombol Desktop */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login" className={`px-5 py-2 rounded-full text-sm font-bold transition ${isScrolled ? 'text-primary hover:bg-green-50' : 'text-white hover:bg-white/20'}`}>
              Masuk
            </Link>
            <Link to="/register" className="px-6 py-2 bg-primary text-white rounded-full text-sm font-bold hover:bg-green-700 transition shadow-lg shadow-green-500/30">
              Regist
            </Link>
            <button
              type="button"
              onClick={handleInstallClick}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition ${
                isScrolled ? 'border border-primary text-primary hover:bg-green-50' : 'border border-white/60 text-white hover:bg-white/15'
              }`}
            >
              <Download size={16} /> Unduh Aplikasi
            </button>
          </div>

          {/* Tombol Hamburger HP */}
          <button 
            className={`md:hidden p-1 rounded-md transition ${isScrolled || isMobileMenuOpen ? 'text-gray-900' : 'text-white'}`}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* Menu Dropdown HP */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-full left-0 w-full bg-white shadow-xl border-t border-gray-100 flex flex-col px-6 py-6 gap-4 animate-fade-in">
            <a href="#home" onClick={() => setIsMobileMenuOpen(false)} className="text-gray-800 font-semibold text-lg hover:text-primary transition">Home</a>
            <a href="#about" onClick={() => setIsMobileMenuOpen(false)} className="text-gray-800 font-semibold text-lg hover:text-primary transition">Who We Are</a>
            <a href="#features" onClick={() => setIsMobileMenuOpen(false)} className="text-gray-800 font-semibold text-lg hover:text-primary transition">Features</a>
            <a href="#contact" onClick={() => setIsMobileMenuOpen(false)} className="text-gray-800 font-semibold text-lg hover:text-primary transition">Contact</a>
            
            <div className="pt-4 mt-2 border-t border-gray-100 flex flex-col gap-3">
              <Link to="/login" className="w-full text-center py-3 text-primary font-bold border border-primary rounded-xl hover:bg-green-50 transition">Masuk</Link>
              <Link to="/register" className="w-full text-center py-3 bg-primary text-white rounded-xl font-bold hover:bg-green-700 transition shadow-md">Regist</Link>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleInstallClick();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 bg-emerald-50 text-emerald-800 rounded-xl font-bold border border-emerald-200"
              >
                <Download size={18} /> Unduh Aplikasi
              </button>
            </div>
          </div>
        )}
      </header>

      {/* =========================================
          SLIDE 1: HERO SECTION (Optimized for Mobile)
          ========================================= */}
      <section id="home" className="relative h-screen flex items-center justify-center pt-16 md:pt-20">
        <div className="absolute inset-0 z-0 overflow-hidden">    
          <img 
            src="/sawah.webp"
            alt="Background sawah padi" 
            className="w-full h-full object-cover"
          />
          {/* Sedikit menggelapkan overlay agar teks putih lebih kontras dan mudah dibaca di HP */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/60 to-black/90 z-20"></div>
        </div>

        <div className="relative z-20 text-center px-4 md:px-6 max-w-4xl mx-auto text-white mt-10 md:mt-0">
          
          {/* Badge utama proposal V5 */}
          <span className="inline-block py-1.5 px-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[10px] md:text-sm font-semibold tracking-widest uppercase mb-4 md:mb-6 animate-fade-in-up">
            Infrastruktur Kliring Rantai Pasok • Terverifikasi Satelit
          </span>
          
          <h1 className="text-3xl md:text-6xl font-extrabold tracking-tighter mb-4 md:mb-6 leading-[1.25] md:leading-[1.15]">
            Putus Rantai Ijon Petani via{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-300">Kliring Input Pra-Panen</span>
          </h1>
          
          <p className="text-sm md:text-xl text-gray-200 font-light mb-8 md:mb-10 max-w-4xl mx-auto leading-relaxed px-2">
            Ekosistem kliring rantai pasok gabah bagi petani padi gurem (&lt;0,5 ha), Koperasi Desa (Kopdes), dan pabrik penggilingan padi melalui kontrak maju terverifikasi satelit Sentinel-1/2 tanpa bottleneck kredit bank di fase awal.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center justify-center gap-2 px-6 md:px-8 py-3 md:py-4 bg-primary text-white rounded-full font-bold text-sm md:text-lg hover:bg-green-700 transition transform hover:-translate-y-1 shadow-2xl"
            >
              <Download size={19} /> Unduh Aplikasi
            </button>
            <a href="#about" className="inline-flex items-center gap-2 px-6 md:px-8 py-3 md:py-4 bg-white text-gray-900 rounded-full font-bold text-sm md:text-lg hover:bg-gray-100 transition transform hover:-translate-y-1 shadow-2xl">
              Pelajari Solusi <ArrowRight size={16} className="md:w-[18px] md:h-[18px]" />
            </a>
          </div>
        </div>
      </section>

      {/* =========================================
          SLIDE 2: WHO WE ARE (About & Tim Proposal)
          ========================================= */}
      <section id="about" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">Who We Are</h2>
            <p className="text-xl text-gray-500 max-w-3xl mx-auto">
              Infrastruktur kliring prapanen untuk memutus jeratan ijon petani padi gurem di Kabupaten Barru, dan Sulawesi Selatan.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-16 items-center mb-24">
            <div className="space-y-6 text-lg text-gray-600 leading-relaxed">
              <p>
                <strong>Agro Celebes</strong> menargetkan <strong>petani padi gurem (&lt;0,5 ha)</strong> yang menghadapi jeratan bunga ijon 40–60% di Kabupaten Barru, dan Sulawesi Selatan.
              </p>
              <p>
                Melalui <strong>Direct Offtaker Input Clearing</strong>, DP pabrik disalurkan melalui rekening penampung khusus yang dikendalikan Kopdes. Tidak ada dana yang mengendap di rekening perusahaan (0%); model ini menjaga kepatuhan <em>Anti-Shadow Banking</em>.
              </p>
              <p>
                Sejak Tahun ke-1, <strong>Closed-Loop Saprotan</strong> (pupuk fisik) dan <strong>Dana Talangan Kas Kecil Upah Buruh</strong> disalurkan berdasarkan Portofolio Rekam Jejak Petani. Integrasi BPD Sulselbar, Asuransi Jasindo, dan aplikasi mobile native Android direncanakan untuk ekspansi Tahun ke-2+.
              </p>
            </div>
            
            {/* Nilai Inti Proposal */}
            <div className="bg-[#022c22] p-8 md:p-10 rounded-3xl border border-[#064e3b] shadow-2xl space-y-8 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-green-500 rounded-full filter blur-[70px] opacity-20 group-hover:opacity-30 transition-opacity duration-500"></div>
              <div className="absolute bottom-0 left-0 w-40 h-40 bg-yellow-500 rounded-full filter blur-[70px] opacity-10 group-hover:opacity-20 transition-opacity duration-500"></div>

              <div className="flex gap-5 relative z-10">
                <div className="w-14 h-14 bg-white/10 border border-white/20 text-blue-400 rounded-2xl flex items-center justify-center flex-shrink-0 backdrop-blur-md">
                  <Lock size={28}/>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">Direct Offtaker Input Clearing</h3>
                  <p className="text-sm text-green-50/70 leading-relaxed font-light">DP pabrik masuk ke rekening penampung khusus Kopdes (0% dana di platform) untuk pupuk fisik dan kas kecil upah tanpa birokrasi bank.</p>
                </div>
              </div>

              <div className="flex gap-5 relative z-10">
                <div className="w-14 h-14 bg-white/10 border border-white/20 text-green-400 rounded-2xl flex items-center justify-center flex-shrink-0 backdrop-blur-md">
                  <ShieldCheck size={28}/>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">Audit Makro-Poligon Sentinel-1/2 & LYRI</h3>
                  <p className="text-sm text-green-50/70 leading-relaxed font-light">Verifikasi klaster sawah tiap 5 hari melalui fusi radar penembus awan Sentinel-1, optik Sentinel-2, agroklimat BMKG, dan Portofolio Petani.</p>
                </div>
              </div>

              <div className="flex gap-5 relative z-10">
                <div className="w-14 h-14 bg-white/10 border border-white/20 text-yellow-400 rounded-2xl flex items-center justify-center flex-shrink-0 backdrop-blur-md">
                  <Zap size={28}/>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">PWA Offline-First & Assisted Onboarding</h3>
                  <p className="text-sm text-green-50/70 leading-relaxed font-light">Pencatatan tanpa sinyal di sawah (IndexedDB + UUID anti-duplikasi), panduan suara lokal, dan pemetaan poligon terpusat oleh operator Kopdes.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 mb-24">
            <article className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6 text-center">
              <p className="text-3xl font-black text-emerald-800">+117%</p>
              <h3 className="mt-2 font-bold text-gray-900">Pendapatan Bersih Petani</h3>
              <p className="mt-1 text-sm text-gray-600">Rp 20,62 juta/ha vs Rp 9,5 juta/ha skema ijon</p>
            </article>
            <article className="rounded-2xl border border-amber-100 bg-amber-50 p-6 text-center">
              <p className="text-3xl font-black text-amber-800">Rp 6.487/kg</p>
              <h3 className="mt-2 font-bold text-gray-900">HPP + 50% Upside Collar</h3>
              <p className="mt-1 text-sm text-gray-600">Petani berbagi setengah kenaikan harga pasar di atas HPP</p>
            </article>
            <article className="rounded-2xl border border-blue-100 bg-blue-50 p-6 text-center">
              <p className="text-3xl font-black text-blue-800">7,0 ha</p>
              <h3 className="mt-2 font-bold text-gray-900">Klaster Pilot Lawallu</h3>
              <p className="mt-1 text-sm text-gray-600">30 Ton GKP • target buffer 28%</p>
            </article>
          </div>

          {/* Profil Developer / Leadership Team Proposal */}
          <div className="text-center mb-12">
            <h3 className="text-3xl font-extrabold text-gray-900 mb-2">PANENLINK</h3>
            <p className="text-gray-500 max-w-2xl mx-auto">Team ID: S0403 • Pengembang dan arsitek di balik platform Agro Celebes.</p>
          </div>

          {/* Grid 2 Anggota Tim Terpusat Rapi */}
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {teamMembers.map((member, idx) => (
              <div key={idx} className="bg-white border border-gray-100 rounded-3xl p-8 text-center shadow-sm hover:shadow-xl transition duration-300 group flex flex-col justify-between">
                <div>
                  <div className="w-32 h-32 mx-auto rounded-full overflow-hidden mb-6 border-4 border-gray-50 group-hover:border-primary transition duration-300">
                    <img src={member.image} alt={member.name} className="w-full h-full object-cover" />
                  </div>
                  <h4 className="text-xl font-bold text-gray-900 mb-1">{member.name}</h4>
                  <p className="text-primary font-semibold text-sm mb-3">{member.role}</p>
                  <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-xl border border-gray-100 mb-4">{member.school}</p>
                </div>
                <a 
                  href={member.linkedin} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="inline-flex items-center justify-center gap-2 text-xs font-bold text-blue-600 hover:underline pt-2"
                >
                  <Linkedin size={16} /> Profil LinkedIn
                </a>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* =========================================
          SLIDE 3: FITUR UTAMA PROPOSAL
          ========================================= */}
      <section id="features" className="py-24 bg-[#022c22] text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-yellow-500 rounded-full filter blur-[160px] opacity-20"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-green-500 rounded-full filter blur-[150px] opacity-20"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold mb-4">Inovasi Teknologi Agro Celebes</h2>
            <p className="text-xl text-green-100/80 max-w-2xl mx-auto">Kliring input, verifikasi satelit, dan layanan digital yang dirancang untuk kebutuhan petani serta Kopdes.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Fitur 1 */}
            <div className="bg-white/5 border border-white/10 border-t-white/20 rounded-3xl p-8 backdrop-blur-md hover:bg-white/10 transition-all duration-300 hover:-translate-y-2 shadow-2xl">
              <Leaf className="text-green-400 w-14 h-14 mb-6" />
              <h3 className="text-2xl font-bold mb-3 text-white">Forward Contract & Closed-Loop Saprotan</h3>
              <p className="text-green-50/70 leading-relaxed font-light text-sm">
                Kontrak maju bilateral Kopdes–Pabrik dengan <em>Dynamic Price Collar</em> (HPP Rp 6.487/kg + bagi hasil 50% kenaikan pasar) dan penyaluran pupuk fisik tertutup tanpa kebocoran tunai.
              </p>
            </div>
            
            {/* Fitur 2 */}
            <div className="bg-white/5 border border-white/10 border-t-white/20 rounded-3xl p-8 backdrop-blur-md hover:bg-white/10 transition-all duration-300 hover:-translate-y-2 shadow-2xl">
              <BrainCircuit className="text-yellow-400 w-14 h-14 mb-6" />
              <h3 className="text-2xl font-bold mb-3 text-white">Satelit Komersial Sentinel-1/2 & LYRI</h3>
              <p className="text-green-50/70 leading-relaxed font-light text-sm">
                Agregasi makro-poligon klaster berbasis STAC API dan radar SAR penembus awan untuk proyeksi tonase mingguan serta deteksi anomali pertumbuhan padi.
              </p>
            </div>
            
            {/* Fitur 3 */}
            <div className="bg-white/5 border border-white/10 border-t-white/20 rounded-3xl p-8 backdrop-blur-md hover:bg-white/10 transition-all duration-300 hover:-translate-y-2 shadow-2xl">
              <Map className="text-blue-400 w-14 h-14 mb-6" />
              <h3 className="text-2xl font-bold mb-3 text-white">PWA Offline-First & AI Penyuluh GAP</h3>
              <p className="text-green-50/70 leading-relaxed font-light text-sm">
                Aplikasi ringan yang dapat diunduh ke HP dan bekerja di area blank-spot, dilengkapi asisten agronomi standar FAO GAP dan logistik truk mitra Kopdes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================
          SLIDE 4: CONTACT & REACH (Barru & Sulawesi)
          ========================================= */}
      <section id="contact" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            
            {/* Bagian Teks & Kontak */}
            <div>
              <h2 className="text-4xl font-extrabold text-gray-900 mb-4">Hubungi Kami</h2>
              <p className="text-lg text-gray-600 mb-10">
                Kami terbuka untuk kolaborasi dengan Koperasi Desa (Kopdes / KUD), pabrik penggilingan padi (offtaker), pemerintah daerah, serta mitra perbankan dan asuransi untuk ekspansi Tahun ke-2.
              </p>
              
              <div className="space-y-6 mb-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-600"><Mail size={20}/></div>
                  <div>
                    <p className="text-sm font-bold text-gray-400 uppercase">Email (Project Lead)</p>
                    <p className="text-lg font-bold text-gray-900">aksafigma@gmail.com</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-600"><Phone size={20}/></div>
                  <div>
                    <p className="text-sm font-bold text-gray-400 uppercase">Telepon / WhatsApp</p>
                    <p className="text-lg font-bold text-gray-900">+62 856-5674-1225</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <a href="https://www.linkedin.com/company/agrocelebes" target="_blank" rel="noreferrer" className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 transition"><Linkedin size={20}/></a>
                <a href="#" className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center hover:bg-green-700 transition"><Instagram size={20}/></a>
              </div>
            </div>

            {/* Bagian Peta Sulawesi & Barru */}
            <div className="bg-white p-4 rounded-3xl shadow-xl border border-gray-100">
              <div className="mb-4 px-4 pt-2">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <MapPin className="text-primary"/> Wilayah Pilot & Jangkauan
                </h3>
                <p className="text-sm text-gray-500">
                  Fokus Pilot Perdana: Klaster Kopdes Desa Lawallu, Kabupaten Barru (7,0 ha / kuota kontrak maju 30 ton GKP), dengan target ekspansi ke 15–20 Kopdes (&gt;1.000 ha) di koridor Barru, Parepare, Sidrap, Pinrang, dan Wajo.
                </p>
              </div>
              <div className="w-full h-80 rounded-2xl overflow-hidden bg-gray-200 relative">
                <iframe 
                  width="100%" 
                  height="100%" 
                  frameBorder="0" 
                  scrolling="no" 
                  marginHeight="0" 
                  marginWidth="0" 
                  src="https://maps.google.com/maps?q=Barru,Sulawesi%20Selatan&t=&z=9&ie=UTF8&iwloc=&output=embed"
                  style={{ border: 'none' }}
                  title="Peta Jangkauan Kabupaten Barru & Sulawesi Selatan"
                ></iframe>
              </div>
              <div className="px-4 py-3 text-right">
                <small className="text-xs text-gray-400">
                  <a 
                    href="https://www.google.com/maps/place/Barru,+South+Sulawesi/" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="hover:underline text-blue-600 font-semibold"
                  >
                    Buka Kabupaten Barru di Google Maps
                  </a>
                </small>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-emerald-900 border-t border-emerald-800 py-6 text-center">
        <p className="text-sm text-emerald-100 font-medium">
          © {new Date().getFullYear()} Agro Celebes. Developed by <strong>PanenLink</strong>.
        </p>
        <p className="text-xs text-emerald-300/60 mt-1">
          Infrastruktur Kliring Rantai Pasok & Pembiayaan Input Pra-Panen Terverifikasi Satelit • PanenLink (Team ID: S0403)
        </p>
      </footer>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowInstallGuide(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
            className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-emerald-700">Aplikasi Agro Celebes</p>
                <h2 id="install-guide-title" className="mt-1 text-2xl font-black text-gray-900">
                  {installGuideDevice === 'installed' ? 'Aplikasi sudah terpasang' : 'Pasang aplikasi di HP'}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  {installGuideDevice === 'installed'
                    ? 'Agro Celebes sudah ditambahkan ke perangkat ini. Buka ikon aplikasi dari layar utama untuk mulai menggunakan.'
                    : 'Ikuti langkah sesuai browser. Setelah ditambahkan, Agro Celebes dapat dibuka dari layar utama.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {installGuideDevice !== 'installed' && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <h3 className="mb-3 font-black text-emerald-900">Android · Chrome</h3>
                  <ol className="space-y-3">
                    <InstallStep icon={<MoreVertical size={18} />} text="Buka menu browser (⋮) di Chrome." />
                    <InstallStep icon={<Download size={18} />} text="Pilih “Instal aplikasi” atau “Tambah ke Layar Utama”." />
                    <InstallStep icon={<CheckCircle2 size={18} />} text="Tekan Instal dan tunggu ikon muncul." />
                  </ol>
                </div>
                <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                  <h3 className="mb-3 font-black text-blue-900">iPhone · Safari</h3>
                  <ol className="space-y-3">
                    <InstallStep icon={<Share size={18} />} text="Buka tombol Bagikan di Safari." />
                    <InstallStep icon={<SquarePlus size={18} />} text="Pilih “Tambah ke Layar Utama”." />
                    <InstallStep icon={<CheckCircle2 size={18} />} text="Tekan Tambah untuk menyelesaikan." />
                  </ol>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-6 w-full rounded-xl bg-primary px-5 py-3 font-bold text-white hover:bg-green-700"
            >
              Mengerti
            </button>
          </section>
        </div>
      )}

    </div>
  );
}

function InstallStep({ icon, text }) {
  return (
    <li className="flex items-start gap-3 text-sm leading-relaxed text-gray-700">
      <span className="mt-0.5 shrink-0 text-emerald-700">{icon}</span>
      <span>{text}</span>
    </li>
  );
}