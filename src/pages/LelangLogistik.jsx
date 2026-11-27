import { Truck } from 'lucide-react';

export default function LelangLogistik() {
  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4 py-16">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
          <Truck size={30} />
        </div>
        <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600">Roadmap Tahun ke-2</p>
        <h1 className="mt-2 text-2xl font-black text-gray-900">Modul Co-Opted Rural Logistics</h1>
        <p className="mt-3 text-sm leading-relaxed text-gray-500">
          Modul ini belum tersedia pada demo saat ini dan direncanakan untuk tahap pengembangan Tahun ke-2.
        </p>
      </section>
    </main>
  );
}
