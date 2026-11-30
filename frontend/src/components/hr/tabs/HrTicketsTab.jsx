// src/components/hr/tabs/HrTicketsTab.jsx
// HR Department Support Tickets View for HR Officer & HR Administrator (HR-related tickets only)

import React, { useState, useMemo } from 'react';
import {
  LifeBuoy,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Archive,
  Users,
  MessageSquare,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  normalizeTicketDepartment,
  upsertStoredTicket,
} from '../../../services/employeeService';
import { callOdooKw } from '../../../services/api/apiSlice';
import TicketDetailsModal from '../../employee/TicketDetailsModal';

const STATUS_FILTERS = ['ALL', 'Open', 'In Progress', 'Resolved', 'Closed'];

export default function HrTicketsTab({ tickets = [], onRefreshTickets, currentUser }) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);

  // Strictly scope to HR-related tickets only for HR Officer & HR Administrator
  const hrTickets = useMemo(() => {
    return tickets.filter((t) => normalizeTicketDepartment(t.department, t.topic) === 'HR');
  }, [tickets]);

  const metrics = useMemo(() => {
    const total = hrTickets.length;
    const openCount = hrTickets.filter((t) => t.status === 'Open').length;
    const inProgressCount = hrTickets.filter((t) => t.status === 'In Progress').length;
    const resolvedCount = hrTickets.filter((t) => t.status === 'Resolved').length;
    const closedCount = hrTickets.filter((t) => t.status === 'Closed').length;
    return { total, openCount, inProgressCount, resolvedCount, closedCount };
  }, [hrTickets]);

  const filteredTickets = useMemo(() => {
    return hrTickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${t.id} ${t.subject} ${t.category} ${t.requester} ${t.description || ''} ${t.solution || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hrTickets, statusFilter, searchQuery]);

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
        } catch (err) {
          console.warn('Odoo ticket status sync fallback to local store:', err);
        }
      }

      upsertStoredTicket({
        ...ticket,
        status: nextStatus,
        updatedDate: todayStr,
        solveDate: nextStatus === 'Resolved' || nextStatus === 'Closed' ? new Date().toISOString() : ticket.solveDate,
        resolutionNotes:
          nextStatus === 'Resolved' && !ticket.resolutionNotes
            ? `Resolved by ${currentUser?.name || 'HR Administration'} on ${todayStr}.`
            : ticket.resolutionNotes,
        solution:
          nextStatus === 'Closed' && !ticket.solution
            ? `Verified & closed permanently by ${currentUser?.name || 'HR Administration'}.`
            : ticket.solution,
      });

      if (onRefreshTickets) onRefreshTickets();
      toast.success(`Ticket ${ticket.id} updated to ${nextStatus} (retained in history)`);
    } finally {
      setUpdatingId(null);
    }
  };

  const renderDeptBadge = () => {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
        <Users size={11} /> HR
      </span>
    );
  };

  const renderStatusBadge = (status) => {
    if (status === 'Closed') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
          <Archive size={11} /> Closed
        </span>
      );
    }
    if (status === 'Resolved') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
          <CheckCircle2 size={11} /> Resolved
        </span>
      );
    }
    if (status === 'In Progress') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
          <Clock size={11} /> In Progress
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
        <AlertTriangle size={11} /> Open
      </span>
    );
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* KPI Ribbon (HR-Related Tickets Only) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange-700 block">
            Total HR Tickets
          </span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{metrics.total}</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange-700 block">
            Open Queue
          </span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{metrics.openCount}</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange-700 block">
            In Progress
          </span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{metrics.inProgressCount}</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange-700 block">
            Resolved / Solved
          </span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{metrics.resolvedCount}</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange-700 block">
            Closed Archive
          </span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{metrics.closedCount}</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200">
            <Users size={13} />
            <span>HR Department Tickets Only ({metrics.total})</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            {STATUS_FILTERS.map((st) => (
              <option key={st} value={st}>
                {st === 'ALL' ? 'All Statuses (Open, Resolved, Closed)' : st}
              </option>
            ))}
          </select>

          <div className="relative min-w-[210px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket ID, subject, employee..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:bg-white focus:border-orange-400"
            />
          </div>
        </div>
      </div>

      {/* Persistent Helpdesk Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Subject &amp; Category</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Lifecycle Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <LifeBuoy size={28} className="mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-600">No tickets found for current filters</p>
                  </td>
                </tr>
              ) : (
                filteredTickets.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedTicket(t)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-orange-600 whitespace-nowrap">
                      {t.id}
                      <div className="text-[10px] font-sans font-normal text-slate-400">
                        {t.createdDate || t.date || 'Recent'}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{renderDeptBadge(t.department)}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {t.requester || 'Employee'}
                    </td>
                    <td className="py-3 px-4 max-w-sm">
                      <div className="font-bold text-slate-900 truncate">{t.subject}</div>
                      <div className="text-[11px] text-slate-500 truncate">{t.category}</div>
                      {(t.solution || t.resolutionNotes) && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-100">
                          <MessageSquare size={10} />
                          <span className="truncate max-w-[260px]">{t.solution || t.resolutionNotes}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{renderStatusBadge(t.status)}</td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedTicket(t)}
                          title="View Full Ticket Details"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200 cursor-pointer"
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
                            Mark Solved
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
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 hover:bg-orange-50 hover:text-orange-700 border border-slate-200 hover:border-orange-200 cursor-pointer"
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

      {/* Full Ticket Details & Full-Screen Inspection Modal (matching IT Ticket viewer) */}
      <TicketDetailsModal
        isOpen={Boolean(selectedTicket)}
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        currentUser={currentUser?.name || 'HR Administration'}
        onStatusChange={(ticketId, nextStatus) => {
          const target = tickets.find((tk) => tk.id === ticketId);
          if (target) {
            handleTransitionStatus(target, nextStatus);
            setSelectedTicket((prev) => (prev ? { ...prev, status: nextStatus } : null));
          }
        }}
      />
    </div>
  );
}
