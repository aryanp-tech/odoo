// src/components/it/ItDashboardTab.jsx
// Dedicated IT Overview Dashboard: puts Tickets, Hardware Inventory, Onboarding Alerts & Employee Custody in one view

import React, { useMemo, useState } from 'react';
import {
  Laptop,
  Boxes,
  UserCheck,
  ShieldAlert,
  ArrowRight,
  Plus,
  Search,
  Ticket,
  CheckCircle2,
  Clock,
  Users,
} from 'lucide-react';
import { HARDWARE_CATEGORIES } from './ItHardwareCatalogView';

export default function ItDashboardTab({
  tickets = [],
  inventoryItems = [],
  employees = [],
  hardwareAlerts = [],
  isItOfficer = false,
  onOpenTab,
  onOpenTicketModal,
  onSelectTicket,
  onOpenAddAssetModal,
  onSelectAlertEmployee,
  onSelectEmployeeCustody,
}) {
  const [ticketFilter, setTicketFilter] = useState('ALL');
  const [ticketSearch, setTicketSearch] = useState('');

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (ticketFilter !== 'ALL' && t.status !== ticketFilter) return false;
      if (ticketSearch.trim()) {
        const q = ticketSearch.toLowerCase();
        const hay = `${t.id} ${t.subject} ${t.requester} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, ticketFilter, ticketSearch]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    HARDWARE_CATEGORIES.filter((c) => c.id !== 'ALL').forEach((c) => {
      map[c.id] = { ...c, total: 0, available: 0, assigned: 0 };
    });
    inventoryItems.forEach((item) => {
      let cat = item.category || 'Accessory';
      if (cat === 'External Monitor' || cat === 'Screen') cat = 'Monitor';
      if (cat === 'RAM Module') cat = 'RAM';
      if (!map[cat]) {
        map[cat] = { id: cat, label: cat, total: 0, available: 0, assigned: 0 };
      }
      map[cat].total += 1;
      if (item.status === 'in_stock') map[cat].available += 1;
      if (item.status === 'assigned') map[cat].assigned += 1;
    });
    return Object.values(map);
  }, [inventoryItems]);

  const employeeCustodyRows = useMemo(() => {
    const byEmp = new Map();
    inventoryItems
      .filter((i) => i.status === 'assigned' && i.assignedTo?.name)
      .forEach((item) => {
        const key = String(item.assignedTo.id || item.assignedTo.email || item.assignedTo.name);
        if (!byEmp.has(key)) {
          byEmp.set(key, {
            id: item.assignedTo.id,
            name: item.assignedTo.name,
            email: item.assignedTo.email || '',
            items: [],
          });
        }
        byEmp.get(key).items.push(item);
      });
    return Array.from(byEmp.values()).slice(0, 6);
  }, [inventoryItems]);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Row 1: Recent IT Helpdesk Tickets (7 cols) + Hardware Stock by Category (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: IT Helpdesk Queue Preview */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-900 border border-slate-200 flex items-center justify-center shrink-0">
                  <Ticket size={16} />
                </div>
                <h2 className="text-sm font-bold text-slate-900">IT Helpdesk &amp; Ticket Queue</h2>
              </div>

              <button
                type="button"
                onClick={() => onOpenTab?.('tickets')}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 hover:underline cursor-pointer shrink-0 bg-white px-3 py-1.5 rounded-xl border border-slate-200"
              >
                <span>All Tickets</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {/* Filter Pills & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 my-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL', label: `All (${tickets.length})` },
                  { id: 'Open', label: `Open (${tickets.filter((t) => t.status === 'Open').length})` },
                  { id: 'Resolved', label: `Resolved (${tickets.filter((t) => t.status === 'Resolved').length})` },
                  { id: 'Closed', label: `Closed (${tickets.filter((t) => t.status === 'Closed').length})` },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setTicketFilter(pill.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                      ticketFilter === pill.id
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-slate-50'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[190px]">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  placeholder="Search tickets..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:bg-white focus:border-slate-400"
                />
              </div>
            </div>

            {/* Ticket Rows */}
            <div className="divide-y divide-slate-100 max-h-[240px] overflow-y-auto pr-1">
              {filteredTickets.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No IT tickets match the selected filter.
                </div>
              ) : (
                filteredTickets.slice(0, 8).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTicket?.(t)}
                    className="w-full py-3 px-2.5 hover:bg-slate-50 rounded-xl transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          {t.id}
                        </span>
                        <span className="text-sm font-bold text-slate-900 truncate">{t.subject}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 truncate">
                        {t.requester} • {t.category} • Priority: {t.priority}
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-slate-200 text-slate-900 shrink-0">
                      {t.status}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Hardware Stock by Category */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-900 border border-slate-200 flex items-center justify-center shrink-0">
                  <Boxes size={16} />
                </div>
                <h2 className="text-sm font-bold text-slate-900">Hardware Stock by Category</h2>
              </div>

              <button
                type="button"
                onClick={() => onOpenTab?.('inventory')}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer"
              >
                <span>Open Inventory</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="space-y-2.5 mt-3.5 max-h-[240px] overflow-y-auto pr-1">
              {categoryBreakdown.map((cat) => {
                const pct = cat.total > 0 ? Math.round((cat.available / cat.total) * 100) : 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onOpenTab?.('inventory')}
                    className="w-full text-left space-y-1.5 p-2 rounded-xl bg-slate-50/70 hover:bg-slate-100/70 border border-slate-200/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                      <span>{cat.label}</span>
                      <span>
                        {cat.available} Available / {cat.total} Total ({cat.assigned} Assigned)
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#0F172A] h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Onboarding Hardware Requests & Quick Actions (6 cols) + Employee Equipment Custody (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-900 border border-slate-200 flex items-center justify-center shrink-0">
                <ShieldAlert size={16} />
              </div>
              <h2 className="text-sm font-bold text-slate-900">
                Onboarding Hardware Requests ({hardwareAlerts.length})
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {!isItOfficer && (
                <button
                  type="button"
                  onClick={() => onOpenTicketModal?.()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F172A] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Raise Ticket</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenAddAssetModal?.('Laptop')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-bold cursor-pointer"
              >
                <Plus size={13} />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          {hardwareAlerts.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 space-y-1.5">
              <CheckCircle2 size={26} className="mx-auto text-slate-400" />
              <p className="font-bold text-slate-900">All onboarding hardware requests fulfilled</p>
              <p>New requests from HR onboarding will appear here automatically.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {hardwareAlerts.slice(0, 5).map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onSelectAlertEmployee?.(alert)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{alert.title}</div>
                    <div className="text-xs text-slate-600 truncate mt-0.5">{alert.message}</div>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-[#0F172A] text-white text-xs font-bold shrink-0">
                    Assign &rarr;
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-900 border border-slate-200 flex items-center justify-center shrink-0">
                <Users size={16} />
              </div>
              <h2 className="text-sm font-bold text-slate-900">
                Employee Equipment Custody ({employees.length} Staff)
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenTab?.('employees')}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer"
            >
              <span>Manage Custody</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {employeeCustodyRows.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 space-y-1.5">
              <Laptop size={26} className="mx-auto text-slate-400" />
              <p className="font-bold text-slate-900">No hardware assigned yet</p>
              <p>Assign laptops or peripherals from Hardware &amp; Inventory.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {employeeCustodyRows.map((row) => (
                <button
                  key={`${row.id}-${row.name}`}
                  type="button"
                  onClick={() => onSelectEmployeeCustody?.(row)}
                  className="w-full py-3 px-2.5 hover:bg-slate-50 rounded-xl transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-900 border border-slate-200 font-black text-xs flex items-center justify-center shrink-0">
                      {row.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{row.name}</div>
                      <div className="text-xs text-slate-600 truncate">
                        {row.items.map((it) => it.name).join(', ')}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-900 shrink-0">
                    {row.items.length} {row.items.length === 1 ? 'Unit' : 'Units'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
