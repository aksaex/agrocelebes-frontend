import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Activity, AlertTriangle, FileCheck2, Loader2, RefreshCw, ShieldCheck, Users } from 'lucide-react';

const apiUrl = import.meta.env.VITE_API_URL;
const authConfig = { withCredentials: true };

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [auditResult, setAuditResult] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotalPages, setAuditTotalPages] = useState(1);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const statsResponse = await axios.get(`${apiUrl}/admin/stats`, authConfig);
      setStats(statsResponse.data);
    } catch (error) {
      const message = error.response?.data?.pesan || 'Gagal memuat ringkasan dashboard admin.';
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAuditLogs = useCallback(async (page = 1) => {
    setLogsLoading(true);
    setLogsError('');
    try {
      const response = await axios.get(`${apiUrl}/audit/logs`, {
        ...authConfig,
        params: { page, limit: 20 }
      });
      setLogs(Array.isArray(response.data.logs) ? response.data.logs : []);
      setAuditPage(response.data.pagination?.page || page);
      setAuditTotalPages(Math.max(1, response.data.pagination?.totalPages || 1));
    } catch (error) {
      const message = error.response?.data?.pesan || 'Gagal memuat aktivitas audit.';
      setLogsError(message);
      toast.error(message);
    } finally {
      setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadAuditLogs();
  }, [loadDashboard, loadAuditLogs]);

  const verifyAuditChain = async () => {
    setVerifying(true);
    setAuditResult(null);
    try {
      const response = await axios.get(`${apiUrl}/audit/verify`, authConfig);
      setAuditResult(response.data);
      if (response.data.valid) {
        toast.success('Rantai audit valid.');
      } else {
        toast.error(`Rantai audit bermasalah pada index ${response.data.broken_at}.`);
      }
    } catch (error) {
      const message = error.response?.data?.pesan || 'Gagal memverifikasi audit chain.';
      setAuditResult({ error: message });
      toast.error(message);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 font-sans sm:p-6 lg:p-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600">Pusat Pengawasan</p>
            <h1 className="mt-1 text-2xl font-black text-gray-900 sm:text-3xl">Dashboard Admin</h1>
            <p className="mt-2 text-sm text-gray-500">Ringkasan pengguna, kontrak maju, tonase, dan integritas audit.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              loadDashboard();
              loadAuditLogs(auditPage);
            }}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Muat Ulang
          </button>
        </header>

        {loadError && (
          <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-gray-100 bg-white py-20 text-gray-400">
            <Loader2 size={40} className="mb-4 animate-spin text-indigo-600" />
            <p className="text-sm font-bold">Memuat statistik sistem...</p>
          </div>
        ) : (
          <section aria-label="Statistik sistem" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard
              icon={<Users size={22} />}
              label="Total Pengguna"
              value={Number(stats?.totalUsers || 0).toLocaleString('id-ID')}
              hint="Seluruh workspace"
              tone="blue"
            />
            <MetricCard
              icon={<Users size={22} />}
              label="Total Petani"
              value={Number(stats?.totalPetani || 0).toLocaleString('id-ID')}
              hint="Akun petani terdaftar"
              tone="blue"
            />
            <MetricCard
              icon={<Users size={22} />}
              label="Kopdes Aktif"
              value={Number(stats?.totalKud || 0).toLocaleString('id-ID')}
              hint="Mencakup role legacy yang dinormalisasi"
              tone="indigo"
            />
            <MetricCard
              icon={<Users size={22} />}
              label="Pabrik Mitra"
              value={Number(stats?.totalPabrik || 0).toLocaleString('id-ID')}
              hint="Akun pabrik terdaftar"
              tone="emerald"
            />
            <MetricCard
              icon={<FileCheck2 size={22} />}
              label="Total Kontrak Maju"
              value={Number(stats?.totalKontrak || 0).toLocaleString('id-ID')}
              hint="Seluruh status dan workspace"
              tone="indigo"
            />
            <MetricCard
              icon={<Activity size={22} />}
              label="Total Tonase Kontrak"
              value={`${Number(stats?.totalTonase || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 })} ton`}
              hint="Akumulasi kuota kontrak maju"
              tone="emerald"
            />
            <MetricCard
              icon={<Activity size={22} />}
              label="Klaster Aktif"
              value={Number(stats?.totalKlasterAktif || 0).toLocaleString('id-ID')}
              hint="Workspace dengan petani terdaftar"
              tone="indigo"
            />
            <MetricCard
              icon={<Activity size={22} />}
              label="Rata-rata LYRI"
              value={stats?.rataRataLyri == null ? '—' : Number(stats.rataRataLyri).toLocaleString('id-ID', { maximumFractionDigits: 1 })}
              hint="Skor kesiapan lahan petani"
              tone="blue"
            />
            <MetricCard
              icon={<Activity size={22} />}
              label="Rata-rata MAE Timbangan"
              value={stats?.rataRataMaeTimbangan == null ? '—' : `${Number(stats.rataRataMaeTimbangan).toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg`}
              hint="Selisih prediksi LYRI dan hasil aktual"
              tone="emerald"
            />
          </section>
        )}

        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h2 className="font-black text-gray-900">Integritas Audit Chain</h2>
                <p className="mt-1 text-sm text-gray-500">Periksa kesinambungan hash seluruh catatan audit.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={verifyAuditChain}
              disabled={verifying}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {verifying ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
              {verifying ? 'Memverifikasi...' : 'Verifikasi Integritas Rantai Hash'}
            </button>
          </div>

          {auditResult && (
            <div
              role="status"
              className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 ${
                auditResult.valid
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {auditResult.valid
                ? <ShieldCheck size={20} className="mt-0.5 shrink-0" />
                : <AlertTriangle size={20} className="mt-0.5 shrink-0" />}
              <div>
                <p className="font-black">
                  {auditResult.error
                    ? 'Verifikasi gagal'
                    : auditResult.valid
                      ? 'Rantai Audit Utuh (Valid)'
                      : `Rantai Audit Tidak Valid (index ${auditResult.broken_at ?? 'tidak diketahui'})`}
                </p>
                {auditResult.error ? (
                  <p className="mt-1 text-sm">{auditResult.error}</p>
                ) : (
                  <p className="mt-1 text-sm">
                    {auditResult.total_checked ?? 0} catatan diperiksa.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600">Lintas Workspace</p>
              <h2 className="mt-1 flex items-center gap-2 text-xl font-black text-gray-900">
                <Activity size={21} /> Live Activity Monitor
              </h2>
              <p className="mt-1 text-sm text-gray-500">Aktivitas pengguna, workspace Kopdes, dan bukti hash SHA-256.</p>
            </div>
            <button
              type="button"
              onClick={() => loadAuditLogs(auditPage)}
              disabled={logsLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw size={15} className={logsLoading ? 'animate-spin' : ''} />
              Muat Aktivitas
            </button>
          </div>

          {logsError && (
            <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {logsError}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-gray-200 text-[10px] uppercase tracking-widest text-gray-500">
                <tr>
                  <th className="px-3 py-3">Aktor</th>
                  <th className="px-3 py-3">Peran</th>
                  <th className="px-3 py-3">Aksi</th>
                  <th className="px-3 py-3">Workspace Kopdes</th>
                  <th className="px-3 py-3">Waktu</th>
                  <th className="px-3 py-3">Hash SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logsLoading ? (
                  <tr><td colSpan="6" className="px-3 py-10 text-center font-semibold text-gray-500">Memuat aktivitas audit...</td></tr>
                ) : logs.length === 0 ? (
                  <tr><td colSpan="6" className="px-3 py-10 text-center font-semibold text-gray-500">Belum ada aktivitas audit.</td></tr>
                ) : logs.map((log) => (
                  <tr key={log._id || log.chain_index} className="align-top">
                    <td className="px-3 py-3 font-semibold text-gray-800">{log.actor_id?.nama || 'Sistem'}</td>
                    <td className="px-3 py-3 text-gray-600">{log.actor_id?.role || '—'}</td>
                    <td className="px-3 py-3 font-bold text-indigo-700">{log.event_type}</td>
                    <td className="px-3 py-3 text-gray-600">{log.workspace_id || '—'}</td>
                    <td className="px-3 py-3 whitespace-nowrap text-gray-600">
                      {log.timestamp ? new Date(log.timestamp).toLocaleString('id-ID') : '—'}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-gray-600" title={log.signature_sha256}>
                      {log.signature_sha256 ? `${log.signature_sha256.slice(0, 18)}…` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
            <span className="text-xs font-semibold text-gray-500">Halaman {auditPage} dari {auditTotalPages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => loadAuditLogs(auditPage - 1)}
                disabled={logsLoading || auditPage <= 1}
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-700 disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() => loadAuditLogs(auditPage + 1)}
                disabled={logsLoading || auditPage >= auditTotalPages}
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-700 disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, hint, tone }) {
  const toneStyles = {
    blue: 'bg-blue-50 text-blue-700',
    indigo: 'bg-indigo-50 text-indigo-700',
    emerald: 'bg-emerald-50 text-emerald-700'
  };

  return (
    <article className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`rounded-xl p-3 ${toneStyles[tone]}`}>{icon}</div>
        <p className="text-xs font-black uppercase tracking-widest text-gray-500">{label}</p>
      </div>
      <p className="mt-5 text-3xl font-black text-gray-900">{value}</p>
      <p className="mt-1 text-xs text-gray-500">{hint}</p>
    </article>
  );
}
