// src/pages/superadmin/BiometricSyncPage.jsx
// Super Admin Biometric Machines & Sync Status Console

import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { callOdooKw } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import toast from 'react-hot-toast';
import {
  Fingerprint,
  Plus,
  Trash2,
  RefreshCw,
  Wifi,
  WifiOff,
  Database,
  Clock,
  AlertTriangle,
} from 'lucide-react';

export default function BiometricSyncPage() {
  const sessionUser = getStoredSession() || {};

  const [bioMachines, setBioMachines] = useState([]);
  const [bioSyncedCount, setBioSyncedCount] = useState(0);
  const [missedLogs, setMissedLogs] = useState([]);
  const [statusError, setStatusError] = useState('');
  const [bioLoading, setBioLoading] = useState(false);
  const [bioSyncingId, setBioSyncingId] = useState(null);
  const [newIp, setNewIp] = useState('');
  const [newPort, setNewPort] = useState('4370');
  const [addingMachine, setAddingMachine] = useState(false);

  const loadBiometricStatus = useCallback(async ({ checkDevice = false } = {}) => {
    setBioLoading(true);
    setStatusError('');
    try {
      const [machines, syncedCount, missed] = await Promise.all([
        callOdooKw('zk.machine', 'search_read', [[]], { fields: ['id', 'name', 'port_no'], order: 'id asc' }),
        callOdooKw('zk.machine.attendance', 'search_count', [[]]),
        callOdooKw('miss.biometric', 'search_read', [[]], {
          fields: ['id', 'name', 'fail_date', 'ip_code'],
          order: 'fail_date desc',
          limit: 25,
        }).catch(() => []),
      ]);
      const list = Array.isArray(machines) ? machines : [];
      setBioSyncedCount(Number(syncedCount) || 0);
      setMissedLogs(Array.isArray(missed) ? missed : []);

      if (checkDevice && list.length > 0) {
        try {
          const statusList = await callOdooKw('zk.machine', 'get_sync_status', [list.map((m) => m.id)]);
          if (Array.isArray(statusList)) {
            const byId = new Map(statusList.map((s) => [s.id, s]));
            setBioMachines(list.map((m) => ({ ...m, status: byId.get(m.id) || null })));
            return;
          }
        } catch (err) {
          const msg = err?.data?.arguments?.[0] || err?.data?.message || err?.message || 'Unable to fetch live device status. Restart Odoo if you just updated the backend.';
          setStatusError(msg);
        }
      }
      setBioMachines((prev) => {
        const prevMap = new Map(prev.map((p) => [p.id, p.status]));
        return list.map((m) => ({ ...m, status: prevMap.get(m.id) || null }));
      });
    } catch (err) {
      console.warn('Failed to load biometric machines:', err);
      toast.error('Failed to load biometric devices from Odoo');
    } finally {
      setBioLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBiometricStatus({ checkDevice: true });
  }, [loadBiometricStatus]);

  const handleAddMachine = async (e) => {
    e.preventDefault();
    const ip = newIp.trim();
    const port = Number(newPort) || 4370;
    if (!ip) {
      toast.error('Please enter a biometric machine IP address');
      return;
    }
    setAddingMachine(true);
    try {
      await callOdooKw('zk.machine', 'create', [{ name: ip, port_no: port }]);
      toast.success(`Added biometric machine ${ip}:${port}`);
      setNewIp('');
      setNewPort('4370');
      await loadBiometricStatus({ checkDevice: true });
    } catch (err) {
      toast.error(err?.data?.arguments?.[0] || err?.data?.message || 'Failed to add biometric machine');
    } finally {
      setAddingMachine(false);
    }
  };

  const handleRemoveMachine = async (machine) => {
    try {
      await callOdooKw('zk.machine', 'unlink', [[machine.id]]);
      toast.success(`Removed machine ${machine.name}:${machine.port_no}`);
      await loadBiometricStatus({ checkDevice: false });
    } catch (err) {
      toast.error(err?.data?.arguments?.[0] || err?.data?.message || 'Failed to remove machine');
    }
  };

  const handleSyncMachine = async (machine) => {
    setBioSyncingId(machine.id);
    try {
      await callOdooKw('zk.machine', 'download_attendance', [[machine.id]]);
      toast.success(`Synced biometric punches from ${machine.name}:${machine.port_no}`);
      await loadBiometricStatus({ checkDevice: true });
    } catch (err) {
      toast.error(err?.data?.arguments?.[0] || err?.data?.message || 'Biometric sync failed');
    } finally {
      setBioSyncingId(null);
    }
  };

  const hasConnectedMachine = bioMachines.some((m) => m.status?.connected);
  const totalRemaining = bioMachines.reduce((acc, m) => acc + (m.status?.remaining_not_synced || 0), 0);
  const totalRemainingMonth = bioMachines.reduce((acc, m) => acc + (m.status?.remaining_this_month || 0), 0);
  const totalOnMachine = bioMachines.reduce((acc, m) => acc + (m.status?.total_on_machine || 0), 0);
  const allUnsyncedPunches = bioMachines.flatMap((m) =>
    (m.status?.unsynced_punches || []).map((p) => ({ ...p, machineIp: `${m.name}:${m.port_no}` }))
  );

  const handleClearMissedLogs = async () => {
    if (missedLogs.length === 0) return;
    try {
      await callOdooKw('miss.biometric', 'unlink', [missedLogs.map((l) => l.id)]);
      setMissedLogs([]);
      toast.success('Cleared biometric failure logs');
    } catch {
      toast.error('Failed to clear failure logs');
    }
  };

  const formatUtcToLocal = (dtStr) => {
    if (!dtStr) return '—';
    const d = new Date(dtStr.replace(' ', 'T') + 'Z');
    return Number.isNaN(d.getTime()) ? dtStr : d.toLocaleString();
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800 font-sans antialiased">
      <Sidebar activeTab="admin-biometric" />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-y-auto">
        <TopNavbar user={sessionUser} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto space-y-6">
          {/* Hero Header */}
          <div className="bg-[#FDF1E6] rounded-3xl p-6 sm:p-7 border border-[#F5D5B8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white text-[#F28C28] border border-[#F5D5B8] flex items-center justify-center shrink-0 shadow-2xs">
                <Fingerprint size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
                  Biometric Machines &amp; Sync Monitor
                </h1>
                <p className="text-xs text-slate-600 mt-0.5">
                  Configure ZKTeco device IP &amp; port endpoints, inspect synced vs. remaining punches, and trigger manual syncs
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={bioLoading}
              onClick={() => loadBiometricStatus({ checkDevice: true })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-[#F5D5B8] text-xs font-bold text-slate-900 cursor-pointer shrink-0 shadow-2xs"
            >
              <RefreshCw size={14} className={bioLoading ? 'animate-spin' : ''} />
              <span>Check Live Status</span>
            </button>
          </div>

          {/* Live Status Warning Banner (e.g. if Odoo restart needed or device offline) */}
          {statusError && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Live Device Status Unavailable</div>
                <div className="mt-0.5 text-amber-800">{statusError}</div>
              </div>
            </div>
          )}

          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase text-slate-500">Fetched to Odoo</span>
                <div className="stat-number text-2xl font-bold text-slate-900 mt-1">{bioSyncedCount}</div>
                <span className="text-xs text-slate-500">Total synced punches in Odoo</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FDF1E6] border border-[#F5D5B8] flex items-center justify-center shrink-0">
                <Database size={20} className="text-[#F28C28]" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase text-slate-500">Remaining (Not Synced)</span>
                <div className="stat-number text-2xl font-bold text-slate-900 mt-1">
                  {hasConnectedMachine ? totalRemaining : '—'}
                </div>
                <span className="text-xs text-slate-500">
                  {hasConnectedMachine
                    ? `This month pending: ${totalRemainingMonth}`
                    : 'Click Check Live Status'}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FDF1E6] border border-[#F5D5B8] flex items-center justify-center shrink-0">
                <Clock size={20} className="text-[#F28C28]" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase text-slate-500">Total on Machine</span>
                <div className="stat-number text-2xl font-bold text-slate-900 mt-1">
                  {hasConnectedMachine ? totalOnMachine : '—'}
                </div>
                <span className="text-xs text-slate-500">
                  {bioMachines.length} {bioMachines.length === 1 ? 'device' : 'devices'} configured
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FDF1E6] border border-[#F5D5B8] flex items-center justify-center shrink-0">
                <Fingerprint size={20} className="text-[#F28C28]" />
              </div>
            </div>
          </div>

          {/* Add IP + Port Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">Add Biometric Machine</h2>
            <form onSubmit={handleAddMachine} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <label className="block text-xs font-bold text-slate-700 mb-1">Biometric Machine IP Address</label>
                <input
                  type="text"
                  value={newIp}
                  onChange={(e) => setNewIp(e.target.value)}
                  placeholder="e.g. 122.176.221.74"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">Port Number</label>
                <input
                  type="number"
                  value={newPort}
                  onChange={(e) => setNewPort(e.target.value)}
                  placeholder="4370"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={addingMachine}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus size={14} />
                  <span>{addingMachine ? 'Adding...' : 'Add Machine'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Configured Machines List */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Configured Machines ({bioMachines.length})
              </h2>
            </div>

            {bioMachines.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                No biometric devices configured in Odoo yet. Add an IP address and port above.
              </div>
            ) : (
              <div className="space-y-3">
                {bioMachines.map((m) => {
                  const st = m.status;
                  return (
                    <div
                      key={m.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                          {st?.connected ? (
                            <Wifi size={18} className="text-emerald-600" />
                          ) : (
                            <WifiOff size={18} className="text-slate-400" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 font-mono">
                              {m.name}:{m.port_no}
                            </span>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-slate-700 border border-slate-200">
                              {st ? (st.connected ? `Connected • ${st.total_users} users` : 'Offline / Pending Check') : 'Not Checked'}
                            </span>
                          </div>
                          {st?.connected ? (
                            <div className="text-xs text-slate-600 mt-1 space-y-0.5">
                              <p>
                                Machine Total: <strong>{st.total_on_machine}</strong> • Fetched in Odoo:{' '}
                                <strong>{st.synced_to_odoo}</strong> • Remaining:{' '}
                                <strong>{st.remaining_not_synced}</strong> (This month:{' '}
                                <strong>{st.remaining_this_month}</strong>)
                              </p>
                              <p className="text-slate-500">
                                Latest on Machine: <span className="font-mono">{st.latest_device_punch || '—'}</span> • Latest in Odoo:{' '}
                                <span className="font-mono">{st.latest_odoo_punch || '—'}</span>
                              </p>
                            </div>
                          ) : st?.error ? (
                            <p className="text-xs text-rose-600 mt-1">{st.error}</p>
                          ) : (
                            <p className="text-xs text-slate-500 mt-1">
                              Click &quot;Check Live Status&quot; to inspect machine buffer vs. Odoo database.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={bioSyncingId === m.id}
                          onClick={() => handleSyncMachine(m)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                        >
                          <RefreshCw size={13} className={bioSyncingId === m.id ? 'animate-spin' : ''} />
                          <span>{bioSyncingId === m.id ? 'Syncing...' : 'Sync Now'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveMachine(m)}
                          title="Remove Biometric Device"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 text-xs font-bold cursor-pointer"
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Unsynced Punches on Machine */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Unsynced Punches on Machine ({hasConnectedMachine ? totalRemaining : 0})
                </h2>
                <p className="text-xs text-slate-500">
                  Latest punches present on the biometric device that have not been imported into Odoo yet (showing up to 50 newest)
                </p>
              </div>
            </div>

            {allUnsyncedPunches.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                {hasConnectedMachine
                  ? 'All machine punches are synced with Odoo.'
                  : 'Click "Check Live Status" to inspect unsynced punches on the machine.'}
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="py-3 px-4">Device ID</th>
                      <th className="py-3 px-4">Employee Name</th>
                      <th className="py-3 px-4">Punch Time (IST)</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Machine</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allUnsyncedPunches.map((p, idx) => (
                      <tr key={`${p.user_id}-${p.timestamp}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-900">#{p.user_id}</td>
                        <td className="py-2.5 px-4 font-semibold text-slate-800">{p.name}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-700">{p.timestamp}</td>
                        <td className="py-2.5 px-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {p.punch}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-500">{p.machineIp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Biometric Sync Failures / Missed Cron Alerts (miss.biometric) */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle size={18} className="text-rose-600" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Biometric Sync Failures &amp; Missed Alerts ({missedLogs.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Live failure log from Odoo (`miss.biometric`) whenever a scheduled or manual sync fails
                  </p>
                </div>
              </div>
              {missedLogs.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearMissedLogs}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 text-xs font-bold cursor-pointer"
                >
                  Clear Alerts
                </button>
              )}
            </div>

            {missedLogs.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                No biometric sync failures recorded.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="py-3 px-4">Alert</th>
                      <th className="py-3 px-4">Missed Sync Time</th>
                      <th className="py-3 px-4">Machine IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {missedLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-rose-50/40">
                        <td className="py-2.5 px-4 font-bold text-rose-700">{log.name || 'Biometric Failed'}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-700">{formatUtcToLocal(log.fail_date)}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-800">{log.ip_code || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
