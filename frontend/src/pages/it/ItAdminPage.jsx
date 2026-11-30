// src/pages/it/ItAdminPage.jsx
// Dedicated IT Administration Portal for Latitude TechnoLabs
// Manages all IT Department Helpdesk tickets with the three distinct lifecycle options:
// 1. Open: Ticket remains active in queue
// 2. Resolve: Issue is resolved, but ticket remains open for verification & monitoring
// 3. Close: Provides permanent solution and permanently closes the ticket

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { callOdooKw } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import ItTicketActionModal from '../../components/it/ItTicketActionModal';
import ItCreateTicketModal from '../../components/it/ItCreateTicketModal';
import ItEmployeeEquipmentView from '../../components/it/ItEmployeeEquipmentView';
import ItHardwareCatalogView, { HARDWARE_CATEGORIES } from '../../components/it/ItHardwareCatalogView';
import { useTicketSync } from '../../hooks/useTicketSync';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import {
  getInventoryItems,
  createInventoryItem,
  deleteInventoryItem,
  assignInventoryItem,
  returnInventoryItem,
  upsertStoredTicket,
  getCurrentEmployees,
} from '../../services/employeeService';
import { getStoredNotifications } from '../../services/notificationService';
import {
  Laptop,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Eye,
  Boxes,
  UserCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ItAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionUser = getStoredSession() || {};
  const isItOfficer = sessionUser?.role === 'it_officer';
  const [activeTab, setActiveTab] = useState(() => {
    const t = searchParams.get('tab');
    return t === 'inventory' || t === 'employees' ? t : 'tickets';
  }); // 'tickets' | 'inventory' | 'employees'

  const [localCurrentEmployees, setLocalCurrentEmployees] = useState(() => getCurrentEmployees());

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'inventory' || tabParam === 'tickets' || tabParam === 'employees') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const initialEmpTarget = useMemo(() => {
    const assignEmpName = searchParams.get('assignEmpName');
    const assignEmpEmail = searchParams.get('assignEmpEmail');
    const assignEmpId = searchParams.get('assignEmpId');
    const action = searchParams.get('action');
    if (!assignEmpName && !assignEmpEmail && !assignEmpId) return null;
    return {
      id: assignEmpId,
      name: assignEmpName,
      email: assignEmpEmail,
      openAssignPanel: action === 'assign',
    };
  }, [searchParams]);

  const handleClearInitialTarget = () => {
    if (searchParams.has('assignEmpName') || searchParams.has('assignEmpEmail') || searchParams.has('assignEmpId')) {
      setSearchParams({ tab: 'employees' });
    }
  };

  // IT-only tickets synced reactively via custom hook (auto-reloads on any ticket change)
  const {
    tickets,
    setTickets,
    isLoading: isTicketsLoading,
    reloadTickets,
  } = useTicketSync({
    department: 'IT',
    defaultRequester: sessionUser?.name || 'Employee',
  });
  const [employees, setEmployees] = useState([]);
  const [isEmpLoading, setIsEmpLoading] = useState(false);
  const isLoading = isTicketsLoading || isEmpLoading;

  // Ticket Filters
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'Open' | 'Resolved' | 'Closed'
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Ticket Modals
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Hardware Inventory state
  const [inventoryItems, setInventoryItems] = useState(() => getInventoryItems());
  const [hardwareAlerts, setHardwareAlerts] = useState(() =>
    getStoredNotifications().filter((n) => n.type === 'it_hardware')
  );

  useEffect(() => {
    const handleUpdate = () => {
      setHardwareAlerts(getStoredNotifications().filter((n) => n.type === 'it_hardware'));
    };
    const handleEmpUpdate = () => setLocalCurrentEmployees(getCurrentEmployees());
    const handleInvUpdate = () => setInventoryItems(getInventoryItems());

    window.addEventListener('latitude_notification_update', handleUpdate);
    window.addEventListener('latitude_employees_updated', handleEmpUpdate);
    window.addEventListener('latitude_inventory_updated', handleInvUpdate);
    return () => {
      window.removeEventListener('latitude_notification_update', handleUpdate);
      window.removeEventListener('latitude_employees_updated', handleEmpUpdate);
      window.removeEventListener('latitude_inventory_updated', handleInvUpdate);
    };
  }, []);

  // Inventory Modals
  const [isAddAssetModalOpen, setIsAddAssetModalOpen] = useState(false);
  const [assigningItem, setAssigningItem] = useState(null);
  const [selectedAssigneeEmpId, setSelectedAssigneeEmpId] = useState('');

  // Lock background page scroll whenever Add or Assign modal is open
  useBodyScrollLock(isAddAssetModalOpen || Boolean(assigningItem));

  const [newAssetForm, setNewAssetForm] = useState({
    name: '',
    category: 'Laptop',
    serialNumber: '',
    specifications: '',
    condition: 'Brand New',
    location: 'IT Storage Depot (HQ Makarba)',
  });

  const openAddModalForCategory = (catId = 'Laptop') => {
    setNewAssetForm((prev) => ({
      ...prev,
      category: !catId || catId === 'ALL' ? 'Laptop' : catId,
    }));
    setIsAddAssetModalOpen(true);
  };

  const reloadInventory = () => {
    setInventoryItems(getInventoryItems());
  };

  const handleCreateAsset = (e) => {
    e.preventDefault();
    if (!newAssetForm.name.trim()) {
      toast.error('Please enter product name');
      return;
    }
    createInventoryItem({
      ...newAssetForm,
      serialNumber: newAssetForm.serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
    });
    toast.success(`Hardware asset "${newAssetForm.name}" added to IT Inventory!`);
    setIsAddAssetModalOpen(false);
    setNewAssetForm({
      name: '',
      category: 'Laptop',
      serialNumber: '',
      specifications: '',
      condition: 'Brand New',
      location: 'IT Storage Depot (HQ Makarba)',
    });
    reloadInventory();
  };

  const handleDeleteAsset = (item) => {
    if (window.confirm(`Are you sure you want to remove ${item.name} (${item.serialNumber}) from inventory?`)) {
      deleteInventoryItem(item.id);
      toast.success(`${item.name} removed from inventory`);
      reloadInventory();
    }
  };

  const handleReturnAsset = (item) => {
    returnInventoryItem(item.id);
    toast.success(`${item.name} returned to IT Stock!`);
    reloadInventory();
  };

  const effectiveEmployees = useMemo(() => {
    const mergedMap = new Map();
    localCurrentEmployees.forEach((l) => {
      const email = (l.email || '').toLowerCase();
      const key = email || `id:${l.employee_id || l.id}`;
      mergedMap.set(key, {
        ...l,
        id: l.employee_id || l.id,
        work_email: l.email,
      });
    });

    employees.forEach((emp) => {
      const email = (emp.work_email || '').toLowerCase();
      const key = email || `id:${emp.id}`;
      mergedMap.set(key, { ...(mergedMap.get(key) || {}), ...emp });
    });

    const list = Array.from(mergedMap.values());
    if (list.length > 0) return list;
    return [
      { id: 3, name: 'Aryan Patel', work_email: 'aryan.p@latitudetechnolabs.org', job_title: 'Fullstack Software Engineer' },
      { id: 101, name: 'Aarav Sharma', work_email: 'aarav.sharma@latitudetechnolabs.org', job_title: 'Fullstack Software Engineer' },
      { id: 102, name: 'Priya Mehta', work_email: 'priya.mehta@latitudetechnolabs.org', job_title: 'UI/UX Product Designer' },
      { id: 103, name: 'Rohan Joshi', work_email: 'rohan.joshi@latitudetechnolabs.org', job_title: 'DevOps & Cloud Engineer' },
    ];
  }, [employees, localCurrentEmployees]);

  const handleConfirmAssign = () => {
    if (!assigningItem) return;
    if (!selectedAssigneeEmpId) {
      toast.error('Please select an employee');
      return;
    }
    const emp = effectiveEmployees.find((e) => String(e.id) === String(selectedAssigneeEmpId));
    if (!emp) {
      toast.error('Selected employee not found');
      return;
    }
    assignInventoryItem(assigningItem.id, {
      id: emp.id,
      name: emp.name,
      email: emp.work_email || `${emp.name.toLowerCase().replace(/\s+/g, '.')}@latitudetechnolabs.org`,
      department: emp.department_id ? (Array.isArray(emp.department_id) ? emp.department_id[1] : emp.department_id) : 'General Operations',
    });
    toast.success(`${assigningItem.name} assigned to ${emp.name}!`);
    setAssigningItem(null);
    setSelectedAssigneeEmpId('');
    reloadInventory();
  };

  // Fetch employee list from Odoo 14 for equipment assignment & ticket assignee lookup
  const loadEmployees = async () => {
    setIsEmpLoading(true);
    try {
      const emps = await callOdooKw('hr.employee', 'search_read', [[]], {
        fields: ['id', 'name', 'work_email', 'job_title', 'department_id'],
        order: 'name asc',
      });
      if (Array.isArray(emps) && emps.length > 0) setEmployees(emps);
    } catch {
      // ignore employee fetch error (fallback list handled by effectiveEmployees)
    } finally {
      setIsEmpLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    callOdooKw('hr.employee', 'search_read', [[]], {
      fields: ['id', 'name', 'work_email', 'job_title', 'department_id'],
      order: 'name asc',
    })
      .then((emps) => {
        if (active && Array.isArray(emps) && emps.length > 0) setEmployees(emps);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadItData = async () => {
    await Promise.all([
      loadEmployees(),
      reloadTickets({ silent: false, toastMessage: 'All IT tickets reloaded' }),
    ]);
  };

  // Update Ticket Status & Lifecycle Action
  const handleUpdateTicketStatus = async ({
    rawId,
    ticketId,
    action, // 'open' | 'resolve' | 'close'
    status,
    solution,
    resolutionNotes,
    technician,
  }) => {
    try {
      const odooState = action === 'open' ? 'submit' : 'solve';

      try {
        if (rawId) {
          const existing = await callOdooKw('employee.ticket', 'read', [[rawId]], {
            fields: ['issue'],
          });
          let currentIssue = (existing && existing[0] && existing[0].issue) || '';
          currentIssue = currentIssue.replace(/<div class="it-status-block">[\s\S]*?<\/div>/gi, '');
          currentIssue = currentIssue.replace(/<div class="it-closed-solution">[\s\S]*?<\/div>/gi, '');

          const nowStr = new Date().toLocaleString('en-GB');
          let statusBlock = '';

          if (action === 'close') {
            statusBlock = `
              <div class="it-status-block" style="margin-top:16px;padding:12px;background:#fff7ed;border:1px solid #ea580c;border-radius:8px;">
                <p><strong>Status:</strong> Closed | <strong>Closed Date:</strong> ${nowStr} | <strong>Technician:</strong> ${technician}</p>
              </div>
              <div class="it-closed-solution" style="margin-top:12px;padding:12px;background:#fff7ed;border-left:4px solid #ea580c;border-radius:4px;">
                <h4 style="margin:0 0 6px 0;color:#9a3412;">Permanent Solution:</h4>
                <p style="margin:0;color:#c2410c;">${solution || 'Issue resolved and permanently closed.'}</p>
              </div>
            `;
          } else if (action === 'resolve') {
            statusBlock = `
              <div class="it-status-block" style="margin-top:16px;padding:12px;background:#fff7ed;border:1px solid #f97316;border-radius:8px;">
                <p><strong>Status:</strong> Resolved | <strong>Resolved Date:</strong> ${nowStr} | <strong>Technician:</strong> ${technician}</p>
                ${resolutionNotes ? `<p><strong>Resolution Notes:</strong> ${resolutionNotes}</p>` : ''}
                <p style="color:#c2410c;font-size:12px;"><em>Note: Issue is resolved; ticket remains open for verification & monitoring.</em></p>
              </div>
            `;
          } else {
            statusBlock = `
              <div class="it-status-block" style="margin-top:16px;padding:12px;background:#fff7ed;border:1px solid #ea580c;border-radius:8px;">
                <p><strong>Status:</strong> Open | <strong>Reopened/Active Date:</strong> ${nowStr} | <strong>Technician:</strong> ${technician}</p>
              </div>
            `;
          }

          const updatedIssue = currentIssue + statusBlock;

          await callOdooKw('employee.ticket', 'write', [
            [rawId],
            {
              state: odooState,
              issue: updatedIssue,
            },
          ]);
        }
      } catch (backendErr) {
        console.warn('Odoo ticket write fallback to local state:', backendErr);
      }

      setTickets((prev) => {
        const updated = prev.map((t) => {
          if ((rawId && t.rawId === rawId) || (ticketId && t.id === ticketId)) {
            const nextTicket = {
              ...t,
              status,
              solution: solution !== undefined ? solution : t.solution,
              resolutionNotes: resolutionNotes !== undefined ? resolutionNotes : t.resolutionNotes,
              updatedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
            };
            upsertStoredTicket(nextTicket);
            return nextTicket;
          }
          return t;
        });
        return updated;
      });
    } catch (err) {
      console.error('Failed to update ticket in Odoo:', err);
      throw err;
    }
  };

  // Quick Action Handler directly from table buttons
  const handleQuickAction = async (ticket, action) => {
    if (action === 'close') {
      setSelectedTicket(ticket);
      setIsActionModalOpen(true);
      return;
    }

    try {
      await handleUpdateTicketStatus({
        rawId: ticket.rawId,
        ticketId: ticket.id,
        action,
        status: action === 'resolve' ? 'Resolved' : 'Open',
        technician: sessionUser?.name || 'IT Administrator',
      });
      const msg =
        action === 'resolve'
          ? `Ticket ${ticket.id} marked as Resolved (ticket remains open for verification)`
          : `Ticket ${ticket.id} set to Open`;
      toast.success(msg);
    } catch {
      toast.error('Failed to update ticket status');
    }
  };

  // Create New IT Ticket
  const handleCreateTicket = async (ticketData) => {
    const fullIssue = `<h3>${ticketData.subject}</h3><p><strong>Department:</strong> IT | <strong>Category:</strong> ${ticketData.category} | <strong>Priority:</strong> ${ticketData.priority}${ticketData.deviceAssetTag ? ` | <strong>Asset Tag:</strong> ${ticketData.deviceAssetTag}` : ''}${ticketData.employeeName ? ` | <strong>Target User:</strong> ${ticketData.employeeName}` : ''}</p><div>${ticketData.description}</div>`;

    let newRawId = Date.now();
    try {
      const resId = await callOdooKw('employee.ticket', 'create', [
        {
          topic: 'it_related',
          issue: fullIssue,
          state: 'submit',
        },
      ]);
      if (resId) newRawId = resId;
    } catch (e) {
      console.warn('Odoo ticket creation warning, continuing with local persistence:', e);
    }

    const newTicket = {
      id: `IT-${String(newRawId).slice(-4).padStart(4, '0')}`,
      rawId: newRawId,
      topic: 'it_related',
      department: 'IT Support',
      category: ticketData.category,
      priority: ticketData.priority,
      subject: ticketData.subject,
      description: fullIssue,
      requester: ticketData.employeeName || sessionUser?.name || 'Employee',
      email: '',
      deviceTag: ticketData.deviceAssetTag || '',
      createdDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      updatedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      solveDate: null,
      status: 'Open',
      solution: '',
      resolutionNotes: '',
      rawState: 'submit',
    };

    setTickets((prev) => {
      const updated = [newTicket, ...prev];
      upsertStoredTicket(newTicket);
      return updated;
    });

    toast.success(`IT Ticket ${newTicket.id} created!`);
  };

  // Telemetry Metrics
  const metrics = useMemo(() => {
    const total = tickets.length;
    const open = tickets.filter((t) => t.status === 'Open').length;
    const resolved = tickets.filter((t) => t.status === 'Resolved').length;
    const closed = tickets.filter((t) => t.status === 'Closed').length;
    return { total, open, resolved, closed };
  }, [tickets]);

  // Filtered Tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      // Status Filter
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'Open' && t.status !== 'Open') return false;
        if (statusFilter === 'Resolved' && t.status !== 'Resolved') return false;
        if (statusFilter === 'Closed' && t.status !== 'Closed') return false;
      }
      // Priority Filter
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      // Category Filter
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = t.id.toLowerCase().includes(q);
        const matchesSub = t.subject.toLowerCase().includes(q);
        const matchesReq = t.requester.toLowerCase().includes(q);
        const matchesSol = (t.solution || '').toLowerCase().includes(q);
        const matchesNotes = (t.resolutionNotes || '').toLowerCase().includes(q);
        const matchesCat = t.category.toLowerCase().includes(q);
        if (!matchesId && !matchesSub && !matchesReq && !matchesSol && !matchesNotes && !matchesCat) {
          return false;
        }
      }
      return true;
    });
  }, [tickets, statusFilter, priorityFilter, categoryFilter, searchQuery]);

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-800 font-sans overflow-hidden">
      {/* 1. Sidebar with active tab */}
      <Sidebar activeTab="it-admin" />

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <TopNavbar />

        <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-6">
          {/* HEADER BANNER - Soft light gradient, no harsh border */}
          <div className="bg-gradient-to-r from-[#FFF7ED] via-white to-[#FFEDD5]/50 rounded-3xl p-6 sm:p-7 border border-orange-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white shadow-2xs flex items-center justify-center text-orange-600 shrink-0">
                <Laptop size={24} />
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {activeTab === 'employees'
                  ? 'Employee Equipment Custody'
                  : activeTab === 'inventory'
                  ? 'Hardware & Office Inventory'
                  : 'IT Helpdesk & Ticket Queue'}
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={loadItData}
                disabled={isLoading}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 shadow-2xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
              {activeTab === 'tickets' ? (
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white shadow-xs transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Raise IT Ticket</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAddModalForCategory('Laptop')}
                  className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white shadow-xs transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Add Hardware Product</span>
                </button>
              )}
            </div>
          </div>

          {activeTab === 'employees' ? (
            <ItEmployeeEquipmentView
              employees={effectiveEmployees}
              inventoryItems={inventoryItems}
              onInventoryUpdated={reloadInventory}
              initialTarget={initialEmpTarget}
              onClearInitialTarget={handleClearInitialTarget}
            />
          ) : activeTab === 'tickets' ? (
            <>
              {/* TELEMETRY METRIC CARDS (4 Distinct Pastel Cards) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Total IT Tickets */}
                <div
                  onClick={() => setStatusFilter('ALL')}
                  className={`p-4 rounded-2xl bg-white border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                    statusFilter === 'ALL'
                      ? 'border-orange-500 ring-2 ring-orange-200 font-black'
                      : 'border-slate-200/90 hover:border-orange-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black text-orange-700 uppercase tracking-wider">
                    <span>Total IT Tickets</span>
                    <Laptop size={16} className="text-orange-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                    {metrics.total}
                  </div>
                </div>

                {/* 2. Open Tickets */}
                <div
                  onClick={() => setStatusFilter('Open')}
                  className={`p-4 rounded-2xl bg-white border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                    statusFilter === 'Open'
                      ? 'border-orange-500 ring-2 ring-orange-200 font-black'
                      : 'border-slate-200/90 hover:border-orange-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black text-orange-700 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                      Open Tickets
                    </span>
                    <Clock size={16} className="text-orange-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                    {metrics.open}
                  </div>
                </div>

                {/* 3. Resolved (Open) Tickets */}
                <div
                  onClick={() => setStatusFilter('Resolved')}
                  className={`p-4 rounded-2xl bg-white border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                    statusFilter === 'Resolved'
                      ? 'border-orange-500 ring-2 ring-orange-200 font-black'
                      : 'border-slate-200/90 hover:border-orange-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black text-orange-700 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-orange-600" />
                      Resolved (Open)
                    </span>
                    <CheckCircle2 size={16} className="text-orange-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                    {metrics.resolved}
                  </div>
                </div>

                {/* 4. Permanently Closed Tickets */}
                <div
                  onClick={() => setStatusFilter('Closed')}
                  className={`p-4 rounded-2xl bg-white border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                    statusFilter === 'Closed'
                      ? 'border-orange-500 ring-2 ring-orange-200 font-black'
                      : 'border-slate-200/90 hover:border-orange-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black text-orange-700 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <Lock size={14} className="text-orange-600" />
                      Permanently Closed
                    </span>
                    <Lock size={16} className="text-orange-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                    {metrics.closed}
                  </div>
                </div>
              </div>

          {/* FILTER BAR - Active pill in dark color, inactive in light color */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Status Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              {[
                { id: 'ALL', label: 'All Tickets', count: metrics.total },
                { id: 'Open', label: 'Open', count: metrics.open },
                { id: 'Resolved', label: 'Resolved (Open)', count: metrics.resolved },
                { id: 'Closed', label: 'Permanently Closed', count: metrics.closed },
              ].map((pill) => {
                const isActive = statusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-slate-900 text-white font-bold shadow-xs'
                        : 'bg-white/85 hover:bg-white text-slate-800 font-semibold border border-slate-200/80'
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-800 font-bold'
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Dropdowns & Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-hidden focus:bg-white"
              >
                <option value="ALL">All Categories</option>
                <option value="Laptop Hardware & Repair Issue">Laptop Hardware</option>
                <option value="External Monitor & Peripherals">Monitor &amp; Peripherals</option>
                <option value="Office Wi-Fi & LAN Network">Wi-Fi &amp; Network</option>
                <option value="Software License & Tool Installation">Software &amp; License</option>
                <option value="Google Workspace & Email Setup">Google Workspace</option>
                <option value="General IT Support">General IT</option>
              </select>

              {/* Priority Filter */}
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-hidden focus:bg-white"
              >
                <option value="ALL">All Priorities</option>
                <option value="Urgent">Urgent</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              {/* Search */}
              <div className="relative min-w-[220px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search ticket, user, solution..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 focus:outline-hidden focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* TICKETS DIRECTORY TABLE - Clean table, simple rows, no rainbow colors */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  IT Ticket Directory ({filteredTickets.length})
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Review ticket details and execute the 3 actions: Open, Resolve (open for verification), or Close with solution.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Ticket ID &amp; Subject</th>
                    <th className="py-3 px-4">Requester</th>
                    <th className="py-3 px-4">Category / Device</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Timestamps</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <div className="w-7 h-7 border-3 border-orange-600 border-t-transparent rounded-full animate-spin" />
                          <span className="text-xs font-semibold">Loading IT tickets from Odoo...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <Laptop size={28} className="text-slate-300" />
                          <span className="text-xs font-bold text-slate-600">No IT tickets match the criteria</span>
                          <span className="text-[11px] text-slate-400">
                            Try adjusting filters or click "+ Raise IT Ticket"
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((ticket) => (
                      <tr
                        key={ticket.id}
                        onClick={() => {
                          setSelectedTicket(ticket);
                          setIsActionModalOpen(true);
                        }}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        {/* 1. Ticket ID & Subject */}
                        <td
                          className="py-3.5 px-4 cursor-pointer group/cell"
                          title="Click to view full ticket details and lifecycle actions"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 whitespace-nowrap shrink-0 shadow-2xs group-hover/cell:border-orange-300">
                              {ticket.id}
                            </span>
                            <span className="text-xs font-bold text-slate-900 line-clamp-1 group-hover/cell:text-orange-600 transition-colors">
                              {ticket.subject}
                            </span>
                          </div>
                          {ticket.solution && (
                            <div className="text-[11px] text-orange-800 line-clamp-1 mt-1 font-medium flex items-center gap-1">
                              <CheckCircle2 size={12} className="text-orange-600 shrink-0" />
                              <span>Fix: {ticket.solution}</span>
                            </div>
                          )}
                          {ticket.resolutionNotes && !ticket.solution && (
                            <div className="text-[11px] text-orange-800 line-clamp-1 mt-1 font-medium flex items-center gap-1">
                              <Clock size={12} className="text-orange-600 shrink-0" />
                              <span>Notes: {ticket.resolutionNotes}</span>
                            </div>
                          )}
                        </td>

                        {/* 2. Requester */}
                        <td className="py-3.5 px-4 font-semibold text-slate-800">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                              {(ticket.requester || 'EM').slice(0, 2).toUpperCase()}
                            </div>
                            <span className="truncate">{ticket.requester}</span>
                          </div>
                        </td>

                        {/* 3. Category / Device */}
                        <td className="py-3.5 px-4 text-slate-600">
                          <div className="font-medium text-xs text-slate-800">
                            {(ticket.category || '').replace(/&amp;/g, '&')}
                          </div>
                          {ticket.deviceTag && (
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              Tag: {ticket.deviceTag}
                            </div>
                          )}
                        </td>

                        {/* 4. Priority */}
                        <td className="py-3.5 px-4">
                          {ticket.priority === 'Urgent' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              <ShieldAlert size={12} /> Urgent
                            </span>
                          ) : ticket.priority === 'High' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
                              High
                            </span>
                          ) : ticket.priority === 'Medium' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                              Medium
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              Low
                            </span>
                          )}
                        </td>

                        {/* 5. Status Badge */}
                        <td className="py-3.5 px-4">
                          {ticket.status === 'Closed' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-orange-50 text-orange-800 border border-orange-300">
                              <Lock size={12} /> Closed
                            </span>
                          ) : ticket.status === 'Resolved' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-orange-50 text-orange-800 border border-orange-300">
                              <CheckCircle2 size={12} /> Resolved (Open)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                              Open
                            </span>
                          )}
                        </td>

                        {/* 6. Timestamps */}
                        <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                          <div>Created: {ticket.createdDate}</div>
                        </td>

                        {/* 7. Action Controls: The Three Options + Inspect */}
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            {/* Quick Action: Open */}
                            <button
                              type="button"
                              title="Set ticket to Open (Active)"
                              onClick={() => handleQuickAction(ticket, 'open')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                ticket.status === 'Open'
                                  ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                  : 'bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-700 border border-slate-200'
                              }`}
                            >
                              Open
                            </button>

                            {/* Quick Action: Resolve */}
                            <button
                              type="button"
                              title="Mark issue resolved (ticket remains open for verification)"
                              onClick={() => handleQuickAction(ticket, 'resolve')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                ticket.status === 'Resolved'
                                  ? 'bg-orange-100 text-orange-800 border border-orange-300'
                                  : 'bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-800 border border-slate-200'
                              }`}
                            >
                              Resolve
                            </button>

                            {/* Quick Action: Close */}
                            <button
                              type="button"
                              disabled={isItOfficer}
                              title={
                                isItOfficer
                                  ? 'Permanent ticket closure is reserved for IT Administrator'
                                  : 'Provide permanent solution and close ticket'
                              }
                              onClick={() => {
                                if (isItOfficer) {
                                  toast.error(
                                    'Only IT Administrator can permanently close tickets. You can Resolve this ticket for verification.'
                                  );
                                  return;
                                }
                                handleQuickAction(ticket, 'close');
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                                isItOfficer
                                  ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border border-slate-200'
                                  : ticket.status === 'Closed'
                                  ? 'bg-orange-100 text-orange-800 border border-orange-300 cursor-pointer'
                                  : 'bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-800 border border-slate-200 cursor-pointer'
                              }`}
                            >
                              Close
                            </button>

                            {/* Full Inspect / Modal Button */}
                            <button
                              type="button"
                              title="Open Full Ticket Action & Solution Dialog"
                              onClick={() => {
                                setSelectedTicket(ticket);
                                setIsActionModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 transition-colors cursor-pointer"
                            >
                              <Eye size={14} />
                            </button>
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
        /* HARDWARE & OFFICE PRODUCT INVENTORY VIEW (Category-First + In-Page Popup) */
        <ItHardwareCatalogView
          inventoryItems={inventoryItems}
          hardwareAlerts={hardwareAlerts}
          onSelectAlertEmployee={(alert) => {
            const targetName = alert.metadata?.employeeName || '';
            const targetEmail = alert.metadata?.email || '';
            const targetId = alert.metadata?.employeeId || '';
            setSearchParams({
              tab: 'employees',
              ...(targetName ? { assignEmpName: targetName } : {}),
              ...(targetEmail ? { assignEmpEmail: targetEmail } : {}),
              ...(targetId ? { assignEmpId: String(targetId) } : {}),
              action: 'assign',
            });
          }}
          onOpenAddModalForCategory={openAddModalForCategory}
          onAssignItem={(item) => {
            setAssigningItem(item);
            setSelectedAssigneeEmpId(effectiveEmployees[0]?.id ? String(effectiveEmployees[0].id) : '');
          }}
          onReturnItem={handleReturnAsset}
          onDeleteItem={handleDeleteAsset}
        />
      )}
    </main>
  </div>

  {/* ADD HARDWARE PRODUCT MODAL (Category First) */}
  {isAddAssetModalOpen && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150 overscroll-contain">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="bg-gradient-to-r from-[#FFF7ED] via-white to-white p-5 border-b border-orange-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 shadow-2xs flex items-center justify-center text-orange-600 font-bold">
              <Boxes size={20} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Add IT Hardware Product</h3>
              <p className="text-xs text-slate-600 font-medium">Step 1: Choose category, then enter device details</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsAddAssetModalOpen(false)}
            className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreateAsset} className="p-6 space-y-5 overflow-y-auto overscroll-contain">
          {/* Step 1: Select Hardware Category First */}
          <div>
            <label className="block text-xs font-black text-slate-800 uppercase tracking-wider mb-2">
              1. Select Hardware Category *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {HARDWARE_CATEGORIES.filter((cat) => cat.id !== 'ALL').map((cat) => {
                const Icon = cat.icon;
                const isSelected = newAssetForm.category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNewAssetForm({ ...newAssetForm, category: cat.id })}
                    className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'bg-orange-50 border-orange-500 text-slate-900 ring-2 ring-orange-500/20 shadow-2xs'
                        : 'bg-slate-50/70 hover:bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                        isSelected ? 'bg-orange-600 text-white border-orange-600' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <Icon size={14} />
                    </div>
                    <span className="text-xs font-bold leading-tight truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Product Information */}
          <div className="pt-2 border-t border-slate-100 space-y-4">
            <div className="text-xs font-black text-slate-800 uppercase tracking-wider">
              2. {HARDWARE_CATEGORIES.find((c) => c.id === newAssetForm.category)?.label || newAssetForm.category} Details
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder={
                    newAssetForm.category === 'Mouse'
                      ? 'e.g. Logitech MX Master 3S'
                      : newAssetForm.category === 'Monitor'
                      ? 'e.g. Dell UltraSharp 27" 4K'
                      : newAssetForm.category === 'Keyboard'
                      ? 'e.g. Keychron K2 Pro Mechanical'
                      : newAssetForm.category === 'Headphones'
                      ? 'e.g. Sony WH-1000XM5 ANC'
                      : 'e.g. MacBook Pro M2 14-inch'
                  }
                  value={newAssetForm.name}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, name: e.target.value })}
                  className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Serial Number / Asset Tag</label>
                <input
                  type="text"
                  placeholder="e.g. SN-MBP-90214"
                  value={newAssetForm.serialNumber}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, serialNumber: e.target.value })}
                  className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Physical Condition</label>
                <select
                  value={newAssetForm.condition}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, condition: e.target.value })}
                  className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400"
                >
                  <option value="Brand New">Brand New</option>
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Refurbished">Refurbished</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Storage Location</label>
                <input
                  type="text"
                  placeholder="e.g. IT Storage Depot (HQ Makarba)"
                  value={newAssetForm.location}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, location: e.target.value })}
                  className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Specifications</label>
              <input
                type="text"
                placeholder="e.g. Apple M2 Pro • 32GB Unified RAM • 512GB SSD"
                value={newAssetForm.specifications}
                onChange={(e) => setNewAssetForm({ ...newAssetForm, specifications: e.target.value })}
                className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsAddAssetModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              Save Hardware Asset
            </button>
          </div>
        </form>
      </div>
    </div>
  )}

  {/* ASSIGN HARDWARE MODAL */}
  {assigningItem && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150 overscroll-contain">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="bg-gradient-to-r from-[#FFF7ED] via-white to-white p-5 border-b border-orange-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 shadow-2xs flex items-center justify-center text-orange-600 font-bold">
              <UserCheck size={20} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Assign Hardware Asset</h3>
              <p className="text-xs text-slate-600 font-medium">Issue device custody to employee</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAssigningItem(null)}
            className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-xs font-bold text-slate-900">{assigningItem.name}</div>
            <div className="text-[11px] text-slate-600 font-mono">SN: {assigningItem.serialNumber}</div>
            <div className="text-[11px] text-slate-500">{assigningItem.specifications}</div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Select Assignee (Employee)</label>
            <select
              value={selectedAssigneeEmpId}
              onChange={(e) => setSelectedAssigneeEmpId(e.target.value)}
              className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white focus:border-orange-400"
            >
              <option value="">-- Choose Employee --</option>
              {effectiveEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} {emp.job_title ? `(${emp.job_title})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setAssigningItem(null)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmAssign}
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              Confirm Issue &amp; Custody
            </button>
          </div>
        </div>
      </div>
    </div>
  )}

      {/* IT TICKET ACTION MODAL (Open / Resolve / Close + Solution entry + Full Screen View) */}
      {isActionModalOpen && selectedTicket && (
        <ItTicketActionModal
          key={selectedTicket.id}
          isOpen={isActionModalOpen}
          ticket={selectedTicket}
          onClose={() => {
            setIsActionModalOpen(false);
            setSelectedTicket(null);
          }}
          currentUser={sessionUser}
          onUpdateTicketStatus={handleUpdateTicketStatus}
        />
      )}

      {/* CREATE IT TICKET MODAL */}
      {isCreateModalOpen && (
        <ItCreateTicketModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          employees={employees}
          onSubmitTicket={handleCreateTicket}
        />
      )}
    </div>
  );
}
