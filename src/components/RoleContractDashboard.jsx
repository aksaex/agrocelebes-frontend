import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { CheckCircle2, Loader2, Plus, RefreshCw, ShieldCheck, Trash2, Warehouse, X } from 'lucide-react';
import { uploadImage } from '../utils/uploadImage';

const apiUrl = import.meta.env.VITE_API_URL;
const statusLabels = {
  draft: 'Draft',
  dp_uploaded: 'Bukti DP diunggah',
  input_allocated: 'Input dialokasikan',
  in_progress: 'Berjalan',
  harvested: 'Dipanen',
  settled: 'Diselesaikan',
  cancelled: 'Dibatalkan'
};

const statusStyles = {
  draft: 'border-gray-200 bg-gray-50 text-gray-600',
  dp_uploaded: 'border-amber-200 bg-amber-50 text-amber-700',
  input_allocated: 'border-blue-200 bg-blue-50 text-blue-700',
  in_progress: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  harvested: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  settled: 'border-green-200 bg-green-50 text-green-700',
  cancelled: 'border-red-200 bg-red-50 text-red-700'
};
const newAllocationRow = () => ({
  petani_id: '',
  jenis: 'saprotan_pupuk',
  jumlah_rp: '',
  kuantitas_fisik: '',
  satuan: 'kg'
});

const getAuthConfig = () => {
  const token = localStorage.getItem('token') || localStorage.getItem('token_agrocelebes');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  return {
    withCredentials: true,
    headers
  };
};

export default function RoleContractDashboard({ role, refreshKey = 0 }) {
  const [contracts, setContracts] = useState([]);
  const [contractAllocations, setContractAllocations] = useState({});
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [settlingContract, setSettlingContract] = useState(null);
  const [settlementFarmers, setSettlementFarmers] = useState([]);
  const [tonnageByFarmer, setTonnageByFarmer] = useState({});
  const [settlementIdempotencyKey, setSettlementIdempotencyKey] = useState('');
  const [settlementForm, setSettlementForm] = useState({
    tonase_aktual_kg: '',
    harga_spot_kg: ''
  });
  const [settlementResult, setSettlementResult] = useState(null);
  const [allocationContract, setAllocationContract] = useState(null);
  const [allocationRows, setAllocationRows] = useState([newAllocationRow()]);
  const [wageAllocation, setWageAllocation] = useState(null);
  const [wageNote, setWageNote] = useState('');
  const [wageProofFile, setWageProofFile] = useState(null);
  const [dpProofContract, setDpProofContract] = useState(null);
  const [dpProofFile, setDpProofFile] = useState(null);
  const [settlementMode, setSettlementMode] = useState('normal');

  const loadContracts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${apiUrl}/contracts`, getAuthConfig());
      const contractRows = Array.isArray(response.data) ? response.data : [];
      setContracts(contractRows);
      if (role === 'kud') {
        const allocationResponses = await Promise.all(contractRows.map(contract => (
          axios.get(`${apiUrl}/contracts/${contract._id}/allocations`, getAuthConfig())
        )));
        setContractAllocations(Object.fromEntries(contractRows.map((contract, index) => [
          contract._id,
          allocationResponses[index].data
        ])));
      }
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal memuat kontrak maju.');
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    loadContracts();
  }, [loadContracts, refreshKey]);

  const handleVerifyDp = async (contractId) => {
    setBusyId(contractId);
    try {
      await axios.put(`${apiUrl}/contracts/${contractId}/verify-dp`, {}, getAuthConfig());
      toast.success('DP dan alokasi input berhasil diverifikasi.');
      await loadContracts();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal memverifikasi DP.');
    } finally {
      setBusyId(null);
    }
  };

  const openAllocation = async (contract) => {
    setBusyId(contract._id);
    try {
      const response = await axios.get(`${apiUrl}/user/petani-list`, getAuthConfig());
      setFarmers(Array.isArray(response.data) ? response.data : []);
      setAllocationContract(contract);
      setAllocationRows([newAllocationRow()]);
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal memuat daftar petani.');
    } finally {
      setBusyId(null);
    }
  };

  const submitAllocations = async (event) => {
    event.preventDefault();
    if (!allocationContract) return;
    const invalidRow = allocationRows.some(row => (
      !row.petani_id ||
      !Number.isFinite(Number(row.jumlah_rp)) ||
      Number(row.jumlah_rp) < 0 ||
      (row.kuantitas_fisik !== '' && (!Number.isFinite(Number(row.kuantitas_fisik)) || Number(row.kuantitas_fisik) < 0))
    ));
    if (invalidRow) {
      toast.error('Lengkapi petani dan nilai alokasi dengan angka yang valid.');
      return;
    }

    setBusyId(allocationContract._id);
    try {
      await axios.post(`${apiUrl}/contracts/${allocationContract._id}/allocate`, {
        allocations: allocationRows.map(row => ({
          petani_id: row.petani_id,
          jenis: row.jenis,
          jumlah_rp: Number(row.jumlah_rp),
          ...(row.kuantitas_fisik !== '' ? { kuantitas_fisik: Number(row.kuantitas_fisik) } : {}),
          satuan: row.satuan
        }))
      }, getAuthConfig());
      toast.success('Alokasi input dan talangan upah berhasil dicatat.');
      setAllocationContract(null);
      await loadContracts();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal membuat alokasi input.');
    } finally {
      setBusyId(null);
    }
  };

  const submitWageDisbursement = async (event) => {
    event.preventDefault();
    if (!wageAllocation || !wageProofFile || !wageNote.trim()) return;
    setBusyId(wageAllocation.contract_id);
    try {
      const deliveryProofUrl = await uploadImage(wageProofFile);
      await axios.put(
        `${apiUrl}/contracts/${wageAllocation.contract_id}/allocations/${wageAllocation._id}/disburse-wage`,
        { delivery_proof_url: deliveryProofUrl, delivery_note: wageNote.trim() },
        getAuthConfig()
      );
      toast.success('Pencairan kas kecil upah berhasil dicatat.');
      setWageAllocation(null);
      setWageNote('');
      setWageProofFile(null);
      await loadContracts();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal mencatat pencairan upah.');
    } finally {
      setBusyId(null);
    }
  };

  const openSettlement = async (contract) => {
    setBusyId(contract._id);
    try {
      const response = await axios.get(`${apiUrl}/contracts/${contract._id}/allocations`, getAuthConfig());
      const farmersForSettlement = [...new Map((response.data || []).map(allocation => {
        const farmer = allocation.petani_id;
        const id = typeof farmer === 'object' ? farmer?._id : farmer;
        return [String(id), { id: String(id), name: farmer?.nama || String(id) }];
      })).values()];
      setSettlementFarmers(farmersForSettlement);
      setTonnageByFarmer(Object.fromEntries(farmersForSettlement.map(farmer => [farmer.id, ''])));
      setSettlingContract(contract);
      setSettlementForm({ tonase_aktual_kg: '', harga_spot_kg: '' });
      setSettlementResult(null);
      setSettlementMode('normal');
      setSettlementIdempotencyKey(crypto.randomUUID());
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal memuat alokasi petani untuk settlement.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSettlement = async (event) => {
    event.preventDefault();
    if (!settlingContract) return;

    const totalTonnage = Number(settlementForm.tonase_aktual_kg);
    const perFarmer = settlementFarmers.map(farmer => ({
      petani_id: farmer.id,
      tonase_aktual_kg: Number(
        settlementFarmers.length === 1 && tonnageByFarmer[farmer.id] === ''
          ? totalTonnage
          : tonnageByFarmer[farmer.id]
      )
    }));
    if (
      perFarmer.some(entry => !Number.isFinite(entry.tonase_aktual_kg) || entry.tonase_aktual_kg < 0) ||
      Math.abs(perFarmer.reduce((sum, entry) => sum + entry.tonase_aktual_kg, 0) - totalTonnage) > 0.01
    ) {
      toast.error('Jumlah tonase per petani harus sama dengan tonase aktual total.');
      return;
    }

    setBusyId(settlingContract._id);
    try {
      const response = await axios.post(
        `${apiUrl}/contracts/${settlingContract._id}/settlement`,
        {
          tonase_timbangan_aktual_kg: totalTonnage,
          harga_spot_panen_kg: Number(settlementForm.harga_spot_kg),
          gagal_panen_parsial: settlementMode === 'gagal_panen_parsial',
          tonase_per_petani: perFarmer,
          idempotency_key: settlementIdempotencyKey
        },
        getAuthConfig()
      );
      setSettlementResult(response.data.settlement);
      toast.success('Settlement panen berhasil dicatat.');
      await loadContracts();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal menyelesaikan settlement.');
    } finally {
      setBusyId(null);
    }
  };

  const closeSettlement = () => {
    setSettlingContract(null);
    setSettlementResult(null);
    setSettlementFarmers([]);
    setTonnageByFarmer({});
    setSettlementIdempotencyKey('');
  };

  const submitDpProof = async (event) => {
    event.preventDefault();
    if (!dpProofContract || !dpProofFile) return;
    setBusyId(dpProofContract._id);
    try {
      const dpProofUrl = await uploadImage(dpProofFile);
      await axios.put(`${apiUrl}/contracts/${dpProofContract._id}/upload-dp-proof`, {
        dp_proof_url: dpProofUrl
      }, getAuthConfig());
      toast.success('Foto bukti DP berhasil diunggah.');
      setDpProofContract(null);
      setDpProofFile(null);
      await loadContracts();
    } catch (error) {
      toast.error(error.response?.data?.pesan || 'Gagal mengunggah bukti DP.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
    <section className="flex w-full flex-col gap-6 animate-fade-in">
      <div className="flex flex-col gap-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">
            <Warehouse size={14} /> Kontrak Maju
          </div>
          <h2 className="text-xl font-black text-gray-900 sm:text-2xl">Siklus Kontrak Bilateral</h2>
          <p className="mt-1 text-sm text-gray-500">Draft → bukti DP → alokasi input → berjalan → panen → selesai.</p>
        </div>
        <button
          type="button"
          onClick={loadContracts}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <Loader2 size={36} className="mb-3 animate-spin text-emerald-600" />
          <p className="text-sm font-bold">Memuat kontrak...</p>
        </div>
      ) : contracts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
          <ShieldCheck size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="font-bold text-gray-700">Belum ada kontrak maju di workspace ini.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {contracts.map((contract) => {
            const canVerify = role === 'pabrik' && contract.status === 'dp_uploaded' && contract.allocation_count > 0;
            const canSettle = role === 'pabrik' && ['input_allocated', 'in_progress'].includes(contract.status);
            const canAllocate = role === 'kud' && contract.status === 'dp_uploaded';
            const canUploadDpProof = role === 'kud' && contract.status === 'draft';
            const kopdesName = contract.kopdes_id?.nama || 'Kopdes';
            const allocations = contractAllocations[contract._id] || [];
            const pendingWages = allocations.filter(allocation => (
              allocation.jenis === 'talangan_upah' && allocation.status === 'allocated'
            ));

            return (
              <article key={contract._id} className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">{contract.komoditas}</p>
                    <h3 className="mt-1 text-lg font-black text-gray-900">{contract.nomor_kontrak}</h3>
                    <p className="mt-1 text-sm text-gray-500">{kopdesName} · {contract.kuota_ton} ton</p>
                  </div>
                  <span className={`rounded-full border px-3 py-1.5 text-[10px] font-black uppercase tracking-widest ${statusStyles[contract.status] || statusStyles.draft}`}>
                    {statusLabels[contract.status] || contract.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <InfoBox label="Nilai DP" value={`Rp ${Number(contract.dp_amount_rp).toLocaleString('id-ID')}`} />
                  <InfoBox
                    label="Alokasi input"
                    value={`Rp ${(Number(contract.total_alokasi_pupuk_rp) + Number(contract.total_alokasi_upah_rp)).toLocaleString('id-ID')}`}
                  />
                </div>

                {role === 'kud' && canAllocate && (
                  <button
                    type="button"
                    onClick={() => openAllocation(contract)}
                    disabled={busyId === contract._id}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busyId === contract._id ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                    Alokasikan DP ke Petani (Saprotan & Upah)
                  </button>
                )}
                {canVerify && (
                  <button
                    type="button"
                    onClick={() => handleVerifyDp(contract._id)}
                    disabled={busyId === contract._id}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busyId === contract._id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                    Verifikasi DP dan Alokasi
                  </button>
                )}
                {role === 'pabrik' && contract.status === 'dp_uploaded' && contract.allocation_count === 0 && (
                  <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
                    Menunggu KUD mencatat alokasi sebelum DP dapat diverifikasi.
                  </p>
                )}
                {canUploadDpProof && (
                  <button
                    type="button"
                    onClick={() => {
                      setDpProofContract(contract);
                      setDpProofFile(null);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-700"
                  >
                    Unggah Bukti DP
                  </button>
                )}
                {canSettle && (
                  <button
                    type="button"
                    onClick={() => openSettlement(contract)}
                    disabled={busyId === contract._id}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                  >
                    {busyId === contract._id ? <Loader2 size={16} className="animate-spin" /> : null}
                    Settlement Panen
                  </button>
                )}
                {pendingWages.map(allocation => (
                  <button
                    key={allocation._id}
                    type="button"
                    onClick={() => {
                      setWageAllocation({ ...allocation, contract_id: contract._id });
                      setWageNote('');
                      setWageProofFile(null);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-800 hover:bg-amber-100"
                  >
                    Cairkan Kas Kecil Upah · Rp {Number(allocation.jumlah_rp).toLocaleString('id-ID')}
                  </button>
                ))}
              </article>
            );
          })}
        </div>
      )}
    </section>
    {settlingContract && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="settlement-title"
          className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="settlement-title" className="text-xl font-black text-gray-900">Selesaikan Panen</h2>
              <p className="mt-1 text-sm text-gray-500">{settlingContract.nomor_kontrak}</p>
            </div>
            <button type="button" onClick={closeSettlement} aria-label="Tutup settlement" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              <X size={20} />
            </button>
          </div>

          {!settlementResult ? (
            <form onSubmit={handleSettlement} className="flex flex-col gap-4">
              <label className="text-xs font-bold text-gray-700">
                Tonase Timbangan Aktual Total (kg)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={settlementForm.tonase_aktual_kg}
                  onChange={(event) => setSettlementForm(current => ({
                    ...current,
                    tonase_aktual_kg: event.target.value
                  }))}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-indigo-500"
                />
              </label>
              {settlementFarmers.length > 1 && (
                <fieldset className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                  <legend className="px-1 text-xs font-black text-indigo-900">Pembagian tonase per petani</legend>
                  <p className="mb-3 text-xs text-gray-600">Jumlah seluruh tonase di bawah harus sama dengan tonase timbangan total.</p>
                  <div className="flex flex-col gap-3">
                    {settlementFarmers.map(farmer => (
                      <label key={farmer.id} className="text-xs font-bold text-gray-700">
                        {farmer.name} (kg)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={tonnageByFarmer[farmer.id] ?? ''}
                          onChange={event => setTonnageByFarmer(current => ({
                            ...current,
                            [farmer.id]: event.target.value
                          }))}
                          className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal"
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-900">
                <input
                  type="checkbox"
                  checked={settlementMode === 'gagal_panen_parsial'}
                  onChange={event => setSettlementMode(event.target.checked ? 'gagal_panen_parsial' : 'normal')}
                  className="mt-0.5 accent-amber-600"
                />
                <span>Gagal panen parsial (pelunasan pokok diprioritaskan; sisa kuota di-roll-over tanpa bunga).</span>
              </label>
              <label className="text-xs font-bold text-gray-700">
                Harga Spot Pasar (Rp/kg)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={settlementForm.harga_spot_kg}
                  onChange={(event) => setSettlementForm(current => ({
                    ...current,
                    harga_spot_kg: event.target.value
                  }))}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-indigo-500"
                />
              </label>
              <button
                type="submit"
                disabled={busyId === settlingContract._id}
                className="mt-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {busyId === settlingContract._id ? 'Menghitung...' : 'Hitung dan Selesaikan'}
              </button>
            </form>
          ) : (
            <div className="flex flex-col gap-3">
              <SettlementValue label="Harga Final" value={`${formatRupiah(settlementResult.harga_final_kg)}/kg`} />
              <SettlementValue label="Gross Revenue" value={formatRupiah(settlementResult.gross_revenue_rp)} />
              <SettlementValue label="Potongan Input" value={formatRupiah(settlementResult.total_input_rp)} />
              {settlementResult.settlement_mode === 'gagal_panen_parsial' && (
                <>
                  <SettlementValue label="Pokok input terbayar" value={formatRupiah(settlementResult.input_repaid_rp)} />
                  <SettlementValue label="Pokok input roll-over" value={formatRupiah(settlementResult.rollover_pokok_input_rp)} />
                  <SettlementValue label="Kuota roll-over musim berikutnya" value={`${Number(settlementResult.rollover_kuota_kg).toLocaleString('id-ID')} kg`} />
                  <SettlementValue label="Bunga roll-over" value={formatRupiah(settlementResult.rollover_interest_rp)} />
                </>
              )}
              <SettlementValue label="Fee Platform (1,5%)" value={formatRupiah(settlementResult.platform_fee_rp)} />
              <SettlementValue label="Fee Kopdes (1%)" value={formatRupiah(settlementResult.kopdes_fee_rp)} />
              <SettlementValue label="Net Income Petani" value={formatRupiah(settlementResult.net_income_petani_rp)} emphasis />
              <button type="button" onClick={closeSettlement} className="mt-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-bold text-white hover:bg-gray-800">
                Tutup
              </button>
            </div>
          )}
        </section>
      </div>
    )}
    {dpProofContract && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
        <section role="dialog" aria-modal="true" aria-labelledby="dp-proof-title" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="dp-proof-title" className="text-xl font-black text-gray-900">Unggah Bukti DP</h2>
              <p className="mt-1 text-sm text-gray-500">{dpProofContract.nomor_kontrak}</p>
            </div>
            <button type="button" onClick={() => setDpProofContract(null)} aria-label="Tutup unggah bukti DP" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={submitDpProof} className="flex flex-col gap-4">
            <label className="text-xs font-bold text-gray-700">
              Foto bukti transfer (kamera atau galeri)
              <input required type="file" accept="image/*" capture="environment" onChange={event => setDpProofFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border border-gray-300 p-2 text-sm font-normal" />
            </label>
            <button type="submit" disabled={busyId === dpProofContract._id} className="rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50">
              {busyId === dpProofContract._id ? 'Mengunggah...' : 'Unggah dan Kirim Bukti'}
            </button>
          </form>
        </section>
      </div>
    )}
    {allocationContract && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
        <section role="dialog" aria-modal="true" aria-labelledby="allocation-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="allocation-title" className="text-xl font-black text-gray-900">Alokasikan DP ke Petani</h2>
              <p className="mt-1 text-sm text-gray-500">{allocationContract.nomor_kontrak} · Saprotan & talangan upah</p>
            </div>
            <button type="button" onClick={() => setAllocationContract(null)} aria-label="Tutup alokasi" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={submitAllocations} className="flex flex-col gap-4">
            {allocationRows.map((row, index) => (
              <div key={index} className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
                <label className="text-xs font-bold text-gray-700 lg:col-span-2">
                  Petani
                  <select required value={row.petani_id} onChange={event => setAllocationRows(current => current.map((item, rowIndex) => rowIndex === index ? { ...item, petani_id: event.target.value } : item))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal">
                    <option value="">Pilih petani</option>
                    {farmers.map(farmer => <option key={farmer._id} value={farmer._id}>{farmer.nama}</option>)}
                  </select>
                </label>
                <label className="text-xs font-bold text-gray-700">
                  Jenis alokasi
                  <select value={row.jenis} onChange={event => setAllocationRows(current => current.map((item, rowIndex) => rowIndex === index ? { ...item, jenis: event.target.value } : item))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal">
                    <option value="saprotan_pupuk">Pupuk</option>
                    <option value="saprotan_benih">Benih</option>
                    <option value="talangan_upah">Talangan upah</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-gray-700">
                  Nilai (Rp)
                  <input required type="number" min="0" step="1" value={row.jumlah_rp} onChange={event => setAllocationRows(current => current.map((item, rowIndex) => rowIndex === index ? { ...item, jumlah_rp: event.target.value } : item))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal" />
                </label>
                <div className="flex items-end gap-2">
                  <label className="flex-1 text-xs font-bold text-gray-700">
                    Kuantitas
                    <input type="number" min="0" step="0.01" value={row.kuantitas_fisik} onChange={event => setAllocationRows(current => current.map((item, rowIndex) => rowIndex === index ? { ...item, kuantitas_fisik: event.target.value } : item))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-normal" />
                  </label>
                  <label className="w-24 text-xs font-bold text-gray-700">
                    Satuan
                    <select value={row.satuan} onChange={event => setAllocationRows(current => current.map((item, rowIndex) => rowIndex === index ? { ...item, satuan: event.target.value } : item))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-2.5 text-sm font-normal">
                      <option value="kg">kg</option>
                      <option value="jam">jam</option>
                      <option value="karung">karung</option>
                      <option value="liter">liter</option>
                    </select>
                  </label>
                </div>
                <button type="button" disabled={allocationRows.length === 1} onClick={() => setAllocationRows(current => current.filter((_, rowIndex) => rowIndex !== index))} aria-label="Hapus baris alokasi" className="justify-self-end rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-30 sm:col-span-2 lg:col-span-5">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setAllocationRows(current => [...current, newAllocationRow()])} className="inline-flex items-center gap-2 self-start rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
              <Plus size={14} /> Tambah baris alokasi
            </button>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setAllocationContract(null)} className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-bold text-gray-600">Batal</button>
              <button type="submit" disabled={busyId === allocationContract._id || farmers.length === 0} className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                {busyId === allocationContract._id ? 'Menyimpan...' : 'Simpan Alokasi'}
              </button>
            </div>
          </form>
        </section>
      </div>
    )}
    {wageAllocation && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
        <section role="dialog" aria-modal="true" aria-labelledby="wage-title" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="wage-title" className="text-xl font-black text-gray-900">Cairkan Kas Kecil Upah</h2>
              <p className="mt-1 text-sm text-gray-500">Rp {Number(wageAllocation.jumlah_rp).toLocaleString('id-ID')}</p>
            </div>
            <button type="button" onClick={() => setWageAllocation(null)} aria-label="Tutup form upah" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={submitWageDisbursement} className="flex flex-col gap-4">
            <label className="text-xs font-bold text-gray-700">
              Catatan serah kas kecil
              <textarea required maxLength={500} value={wageNote} onChange={event => setWageNote(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold text-gray-700">
              Bukti penyerahan (foto/kamera)
              <input required type="file" accept="image/*" capture="environment" onChange={event => setWageProofFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border border-gray-300 p-2 text-sm font-normal" />
            </label>
            <button type="submit" disabled={busyId === wageAllocation.contract_id} className="rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50">
              {busyId === wageAllocation.contract_id ? 'Mengunggah...' : 'Catat Pencairan'}
            </button>
          </form>
        </section>
      </div>
    )}
    </>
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

function SettlementValue({ label, value, emphasis = false }) {
  return (
    <div className={`flex items-center justify-between gap-4 rounded-xl border p-3 ${emphasis ? 'border-emerald-200 bg-emerald-50' : 'border-gray-100 bg-gray-50'}`}>
      <span className="text-xs font-bold text-gray-600">{label}</span>
      <span className={`text-sm font-black ${emphasis ? 'text-emerald-700' : 'text-gray-900'}`}>{value}</span>
    </div>
  );
}

function formatRupiah(value) {
  return `Rp ${Number(value).toLocaleString('id-ID')}`;
}
