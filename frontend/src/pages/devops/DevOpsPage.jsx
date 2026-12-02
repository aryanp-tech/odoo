// src/pages/devops/DevOpsPage.jsx
// Dedicated DevOps & Cloud Infrastructure Workspace (Sidebar-driven: ?tab=tickets | ?tab=infra)

import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { callOdooKw } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import { useTicketSync } from '../../hooks/useTicketSync';
import { getAllEmployees, upsertStoredTicket } from '../../services/employeeService';
import TicketDetailsModal from '../../components/employee/TicketDetailsModal';
import {
  Terminal,
  Server,
  ShieldCheck,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Archive,
  Plus,
  GitBranch,
  Globe,
  Cpu,
  KeyRound,
  X,
  Eye,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';

const DEFAULT_INFRA_NODES = [
  { id: 'eks-in-01', name: 'Production Kubernetes (EKS-IN-01)', region: 'ap-south-1', type: 'Cloud', status: 'Healthy', uptime: '99.98%', load: '42%' },
  { id: 'k8s-stg-01', name: 'Staging Cluster (K8S-STG-01)', region: 'ap-south-1', type: 'Cloud', status: 'Healthy', uptime: '99.91%', load: '28%' },
  { id: 'wg-vpn-hq', name: 'Zero-Trust WireGuard VPN Gateway', region: 'HQ-Makarba', type: 'VPN', status: 'Online', uptime: '100%', load: '19%' },
  { id: 'ci-runner', name: 'GitHub Actions / CI Runner Fleet', region: 'EU-West-2', type: 'CI/CD', status: 'Active', uptime: '99.95%', load: '54%' },
];
const INFRA_STORAGE_KEY = 'latitude_devops_infra_nodes';

export default function DevOpsPage() {
  const [searchParams] = useSearchParams();
  const sessionUser = getStoredSession() || {};
  const activeView = searchParams.get('tab') === 'infra' ? 'infra' : 'tickets';

  const {
    tickets,
    isLoading,
    reloadTickets: loadDevOpsTickets,
  } = useTicketSync({
    department: 'DevOps',
    defaultRequester: sessionUser?.name || 'Engineer',
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [employees, setEmployees] = useState(() => getAllEmployees());
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTicketForm, setNewTicketForm] = useState({
    behalfOf: '',
    subject: '',
    category: 'VPN & SSH Access',
    priority: 'High',
    description: '',
  });
  const [infraNodes, setInfraNodes] = useState(() => {
    try {
      const saved = localStorage.getItem(INFRA_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_INFRA_NODES;
  });
  const [isAddInfraOpen, setIsAddInfraOpen] = useState(false);
  const [newInfraForm, setNewInfraForm] = useState({
    name: '',
    region: 'ap-south-1',
    type: 'VPN',
    status: 'Online',
    uptime: '99.99%',
    load: '15%',
  });

  useEffect(() => {
    let mounted = true;
    callOdooKw('hr.employee', 'search_read', [[]], {
      fields: ['id', 'name', 'work_email', 'department_id', 'job_title'],
      order: 'name asc',
    })
      .then((res) => {
        if (mounted && Array.isArray(res) && res.length > 0) {
          setEmployees(res);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const persistInfraNodes = (nextNodes) => {
    setInfraNodes(nextNodes);
    try {
      localStorage.setItem(INFRA_STORAGE_KEY, JSON.stringify(nextNodes));
    } catch {
      // ignore
    }
  };

  const handleAddInfraNode = (e) => {
    e.preventDefault();
    if (!newInfraForm.name.trim()) {
      toast.error('Please enter a node / VPN name');
      return;
    }
    const created = {
      id: `infra-${Date.now()}`,
      name: newInfraForm.name.trim(),
      region: newInfraForm.region.trim() || 'ap-south-1',
      type: newInfraForm.type,
      status: newInfraForm.status,
      uptime: newInfraForm.uptime.trim() || '99.99%',
      load: newInfraForm.load.trim() || '15%',
    };
    persistInfraNodes([created, ...infraNodes]);
    setIsAddInfraOpen(false);
    setNewInfraForm({ name: '', region: 'ap-south-1', type: 'VPN', status: 'Online', uptime: '99.99%', load: '15%' });
    toast.success(`Added ${created.name}`);
  };

  const handleRemoveInfraNode = (nodeId, nodeName) => {
    const next = infraNodes.filter((n) => n.id !== nodeId);
    persistInfraNodes(next);
    toast.success(`Removed ${nodeName}`);
  };

  const metrics = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === 'Open').length,
      resolved: tickets.filter((t) => t.status === 'Resolved').length,
      closed: tickets.filter((t) => t.status === 'Closed').length,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${t.id} ${t.subject} ${t.category} ${t.requester} ${t.solution || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, statusFilter, searchQuery]);

  const handleTransitionStatus = async (ticket, nextStatus) => {
    setUpdatingId(ticket.id);
    try {
      const todayStr = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      if (ticket.rawId) {
        try {
          const odooState = nextStatus === 'Resolved' || nextStatus === 'Closed' ? 'solve' : 'submit';
          await callOdooKw('employee.ticket', 'write', [[ticket.rawId], { state: odooState }]);
        } catch {
          // fallback to persistent store
        }
      }
      upsertStoredTicket({
        ...ticket,
        status: nextStatus,
        updatedDate: todayStr,
        solution:
          nextStatus === 'Closed' && !ticket.solution
            ? `Verified & sealed by ${sessionUser?.name || 'DevOps Engineer'}.`
            : ticket.solution,
      });
      toast.success(`DevOps ticket ${ticket.id} marked as ${nextStatus}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateDevOpsTicket = async (e) => {
    e.preventDefault();
    if (!newTicketForm.subject.trim()) {
      toast.error('Please enter a ticket subject');
      return;
    }

    const selectedEmp = newTicketForm.behalfOf.trim()
      ? employees.find((emp) => emp.name === newTicketForm.behalfOf.trim())
      : null;
    const requesterName = newTicketForm.behalfOf.trim() || sessionUser?.name || 'DevOps Engineer';
    const requesterEmail = selectedEmp
      ? (selectedEmp.work_email || selectedEmp.email || '')
      : (sessionUser?.email || '');
    const requesterEmpId = selectedEmp
      ? (selectedEmp.employee_id || selectedEmp.id || null)
      : (sessionUser?.employee_id || sessionUser?.id || null);
    const fullIssue = `<h3>${newTicketForm.subject.trim()}</h3><p><strong>Department:</strong> DevOps | <strong>Category:</strong> ${newTicketForm.category} | <strong>Priority:</strong> ${newTicketForm.priority} | <strong>Target User:</strong> ${requesterName}${requesterEmail ? ` | <strong>Target Email:</strong> ${requesterEmail}` : ''}${requesterEmpId ? ` | <strong>Employee ID:</strong> ${requesterEmpId}` : ''}</p><div>${newTicketForm.description || 'DevOps engineering request'}</div>`;
    let rawId = Date.now();
    try {
      const resId = await callOdooKw('employee.ticket', 'create', [
        { topic: 'access_issue', issue: fullIssue, state: 'submit' },
      ]);
      if (resId) rawId = resId;
    } catch {
      // local fallback
    }

    const todayStr = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    upsertStoredTicket({
      id: `TICK-${String(rawId).slice(-4).padStart(4, '0')}`,
      rawId,
      topic: 'access_issue',
      department: 'DevOps',
      category: newTicketForm.category,
      priority: newTicketForm.priority,
      subject: newTicketForm.subject.trim(),
      description: fullIssue,
      requester: requesterName,
      employeeId: requesterEmpId,
      email: requesterEmail,
      createdDate: todayStr,
      status: 'Open',
      solution: '',
    });

    setIsCreateOpen(false);
    setNewTicketForm({ behalfOf: '', subject: '', category: 'VPN & SSH Access', priority: 'High', description: '' });
    toast.success(`DevOps ticket logged for ${requesterName}!`);
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800 font-sans antialiased">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-y-auto">
        <TopNavbar user={sessionUser} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Header Banner + KPI Strip in ONE Orange Hero Container */}
          <div className="bg-[#FDF1E6] rounded-3xl p-5 sm:p-6 border border-[#F5D5B8] shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h1 className="text-2xl font-black text-[#0F172A] tracking-tight flex items-center gap-2.5">
                <Terminal size={22} className="text-[#F28C28]" />
                <span>{activeView === 'infra' ? 'Cloud, VPN & CI/CD Systems' : 'DevOps & Access Queue'}</span>
              </h1>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => loadDevOpsTickets({ silent: false, toastMessage: 'DevOps tickets reloaded' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-xs font-bold text-slate-900 shadow-xs cursor-pointer"
                >
                  <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                  <span>Refresh</span>
                </button>
                {activeView === 'tickets' ? (
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Raise DevOps Ticket</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAddInfraOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Add Cloud / VPN</span>
                  </button>
                )}
              </div>
            </div>

            {activeView === 'tickets' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="bg-white border border-orange-200/80 rounded-2xl p-4 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-orange-700">All DevOps Tickets</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{metrics.total}</div>
                  <span className="text-[11px] text-slate-500 font-medium block mt-0.5">Total infra &amp; access</span>
                </div>
                <div className="bg-white border border-orange-200/80 rounded-2xl p-4 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-orange-700">Open Queue</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{metrics.open}</div>
                  <span className="text-[11px] text-slate-500 font-medium block mt-0.5">Awaiting DevOps action</span>
                </div>
                <div className="bg-white border border-orange-200/80 rounded-2xl p-4 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-orange-700">Resolved</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{metrics.resolved}</div>
                  <span className="text-[11px] text-slate-500 font-medium block mt-0.5">Deployed &amp; verified</span>
                </div>
                <div className="bg-white border border-orange-200/80 rounded-2xl p-4 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-orange-700">Closed Archive</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">{metrics.closed}</div>
                  <span className="text-[11px] text-slate-500 font-medium block mt-0.5">Completed &amp; archived</span>
                </div>
              </div>
            )}
          </div>

          {activeView === 'tickets' ? (
            <>

              {/* Filter Toolbar */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', 'Open', 'In Progress', 'Resolved', 'Closed'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                        statusFilter === st
                          ? 'bg-orange-50 text-orange-700 border border-orange-200'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/70'
                      }`}
                    >
                      {st === 'ALL' ? 'All Statuses' : st}
                    </button>
                  ))}
                </div>

                <div className="relative min-w-[220px]">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search DevOps tickets..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:bg-white focus:border-orange-400"
                  />
                </div>
              </div>

              {/* Ticket Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">Ticket</th>
                        <th className="py-3 px-4">Requester</th>
                        <th className="py-3 px-4">Subject &amp; Category</th>
                        <th className="py-3 px-4">Priority</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTickets.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-slate-400">
                            No DevOps tickets match your filter.
                          </td>
                        </tr>
                      ) : (
                        filteredTickets.map((t) => (
                          <tr key={t.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono font-bold text-orange-600 whitespace-nowrap">
                              {t.id}
                              <div className="text-[10px] font-sans font-normal text-slate-400">
                                {t.createdDate || 'Recent'}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                              {t.requester}
                            </td>
                            <td className="py-3 px-4 max-w-sm">
                              <div className="font-bold text-slate-900 truncate">{t.subject}</div>
                              <div className="text-[11px] text-slate-500">{t.category}</div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                                {t.priority}
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {t.status === 'Closed' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                  <Archive size={11} /> Closed
                                </span>
                              ) : t.status === 'Resolved' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                                  <CheckCircle2 size={11} /> Resolved
                                </span>
                              ) : t.status === 'In Progress' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
                                  <Clock size={11} /> In Progress
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                  <AlertTriangle size={11} /> Open
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedTicket(t)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 cursor-pointer"
                                  title="View Full Ticket"
                                >
                                  <Eye size={12} />
                                  <span>View</span>
                                </button>
                                {t.status !== 'Resolved' && (
                                  <button
                                    type="button"
                                    disabled={updatingId === t.id}
                                    onClick={() => handleTransitionStatus(t, 'Resolved')}
                                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 cursor-pointer"
                                  >
                                    Resolve
                                  </button>
                                )}
                                {t.status !== 'Closed' && (
                                  <button
                                    type="button"
                                    disabled={updatingId === t.id}
                                    onClick={() => handleTransitionStatus(t, 'Closed')}
                                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 cursor-pointer"
                                  >
                                    Close
                                  </button>
                                )}
                                {(t.status === 'Resolved' || t.status === 'Closed') && (
                                  <button
                                    type="button"
                                    disabled={updatingId === t.id}
                                    onClick={() => handleTransitionStatus(t, 'Open')}
                                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 cursor-pointer"
                                  >
                                    Reopen
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            /* Cloud & Infrastructure Health Cards */
            infraNodes.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-2xs">
                <Server size={28} className="mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-bold text-slate-700">No Cloud or VPN nodes configured</p>
                <p className="text-xs text-slate-500 mt-1">Click &quot;Add Cloud / VPN&quot; above to register a cluster, VPN gateway, or CI runner.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {infraNodes.map((node) => (
                  <div
                    key={node.id || node.name}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 flex items-center justify-center shrink-0">
                        {node.type === 'VPN' || node.name.includes('VPN') ? (
                          <KeyRound size={18} />
                        ) : node.type === 'CI/CD' || node.name.includes('CI') ? (
                          <GitBranch size={18} />
                        ) : (
                          <Server size={18} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{node.name}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Globe size={12} /> {node.region}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Cpu size={12} /> CPU Load: {node.load}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                          <ShieldCheck size={12} /> {node.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveInfraNode(node.id, node.name)}
                          title="Remove Cloud / VPN Node"
                          className="p-1.5 rounded-lg bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 cursor-pointer transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">Uptime {node.uptime}</div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </main>
      </div>

      {/* Create DevOps Ticket Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-black text-slate-900">Log DevOps / Access Request</h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateDevOpsTicket} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Raise On Behalf Of (Employee)</label>
                <select
                  value={newTicketForm.behalfOf}
                  onChange={(e) => setNewTicketForm((p) => ({ ...p, behalfOf: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                >
                  <option value="">Myself ({sessionUser?.name || 'DevOps Engineer'})</option>
                  {employees.map((emp) => (
                    <option key={emp.id || emp.name} value={emp.name}>
                      {emp.name}{emp.job_title ? ` — ${emp.job_title}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={newTicketForm.subject}
                  onChange={(e) => setNewTicketForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="e.g., Grant production read-only kubectl role"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={newTicketForm.category}
                    onChange={(e) => setNewTicketForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value="VPN & SSH Access">VPN &amp; SSH Access</option>
                    <option value="AWS & IAM Permissions">AWS &amp; IAM Permissions</option>
                    <option value="CI/CD Pipeline">CI/CD Pipeline</option>
                    <option value="Kubernetes & Staging">Kubernetes &amp; Staging</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={newTicketForm.priority}
                    onChange={(e) => setNewTicketForm((p) => ({ ...p, priority: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Details</label>
                <textarea
                  rows={3}
                  value={newTicketForm.description}
                  onChange={(e) => setNewTicketForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe cluster, repository, or access details..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold cursor-pointer"
                >
                  Create Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Cloud / VPN Node Modal */}
      {isAddInfraOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-black text-slate-900">Add Cloud / VPN Node</h3>
              <button
                type="button"
                onClick={() => setIsAddInfraOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddInfraNode} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Node / Gateway Name</label>
                <input
                  type="text"
                  required
                  value={newInfraForm.name}
                  onChange={(e) => setNewInfraForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., AWS Mumbai VPN Gateway 02"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Type</label>
                  <select
                    value={newInfraForm.type}
                    onChange={(e) => setNewInfraForm((p) => ({ ...p, type: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value="VPN">VPN Gateway</option>
                    <option value="Cloud">Cloud Cluster</option>
                    <option value="CI/CD">CI/CD Runner</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Region / Location</label>
                  <input
                    type="text"
                    value={newInfraForm.region}
                    onChange={(e) => setNewInfraForm((p) => ({ ...p, region: e.target.value }))}
                    placeholder="ap-south-1"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={newInfraForm.status}
                    onChange={(e) => setNewInfraForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value="Online">Online</option>
                    <option value="Healthy">Healthy</option>
                    <option value="Active">Active</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Uptime</label>
                  <input
                    type="text"
                    value={newInfraForm.uptime}
                    onChange={(e) => setNewInfraForm((p) => ({ ...p, uptime: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">CPU Load</label>
                  <input
                    type="text"
                    value={newInfraForm.load}
                    onChange={(e) => setNewInfraForm((p) => ({ ...p, load: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddInfraOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                >
                  Add Node
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Ticket Details Modal */}
      {selectedTicket && (
        <TicketDetailsModal
          isOpen={Boolean(selectedTicket)}
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          currentUser={sessionUser?.name || 'DevOps Engineer'}
          onStatusChange={(_, nextStatus) => {
            handleTransitionStatus(selectedTicket, nextStatus);
            setSelectedTicket((prev) => (prev ? { ...prev, status: nextStatus } : null));
          }}
        />
      )}
    </div>
  );
}
