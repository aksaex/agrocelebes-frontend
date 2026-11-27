import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';
import { uploadImage } from '../utils/uploadImage';

const apiUrl = import.meta.env.VITE_API_URL || '/api';

export default function BandingSubmissionModal({ escrow, onClose }) {
  const [form, setForm] = useState({ deskripsi: '', lat: '', lng: '' });
  const [foto, setFoto] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const coordinates = escrow?.petani_id?.koordinat_lokasi || {};
    setForm(current => ({
      ...current,
      lat: coordinates.lat ?? '',
      lng: coordinates.lng ?? ''
    }));
  }, [escrow]);

  const submit = async (event) => {
    event.preventDefault();
    if (!foto) {
      toast.error('Pilih foto bukti fisik terlebih dahulu.');
      return;
    }

    setBusy(true);
    try {
      const fotoUrl = await uploadImage(foto);
      const token = localStorage.getItem('token') || localStorage.getItem('token_agrocelebes');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.post(`${apiUrl}/banding`, {
        escrow_id: escrow._id,
        deskripsi: form.deskripsi,
        foto: fotoUrl,
        lat: Number(form.lat),
        lng: Number(form.lng)
      }, {
        withCredentials: true,
        headers
      });
      toast.success('Banding fisik berhasil diajukan.');
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal mengirim banding fisik.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="banding-title" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="banding-title" className="text-lg font-black text-gray-900">Ajukan Banding Fisik</h2>
            <p className="mt-1 text-sm text-gray-500">Escrow {escrow?.komoditas || ''}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup form banding" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="text-xs font-bold text-gray-700">
            Alasan banding
            <textarea required minLength={5} value={form.deskripsi} onChange={event => setForm(current => ({ ...current, deskripsi: event.target.value }))} rows={3} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-gray-700">
            Foto bukti (kamera atau galeri)
            <input required type="file" accept="image/*" capture="environment" onChange={event => setFoto(event.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border border-gray-300 p-2 text-sm font-normal" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-gray-700">
              Latitude
              <input required type="number" step="any" value={form.lat} onChange={event => setForm(current => ({ ...current, lat: event.target.value }))} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold text-gray-700">
              Longitude
              <input required type="number" step="any" value={form.lng} onChange={event => setForm(current => ({ ...current, lng: event.target.value }))} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" />
            </label>
          </div>
          <button type="submit" disabled={busy} className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
            {busy ? 'Mengunggah dan mengirim...' : 'Kirim Banding'}
          </button>
        </form>
      </section>
    </div>
  );
}
