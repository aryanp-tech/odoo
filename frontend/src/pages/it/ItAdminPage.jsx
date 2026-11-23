// src/pages/it/ItAdminPage.jsx
// Dedicated IT Administration Portal for Latitude TechnoLabs
// Manages all IT Department Helpdesk tickets with the three distinct lifecycle options:
// 1. Open: Ticket remains active in queue
// 2. Resolve: Issue is resolved, but ticket remains open for verification & monitoring
// 3. Close: Provides permanent solution and permanently closes the ticket

import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { callOdooKw } from '../../services/api/apiSlice';
import { getStoredSession } from '../../services/authService';
import ItTicketActionModal from '../../components/it/ItTicketActionModal';
import ItCreateTicketModal from '../../components/it/ItCreateTicketModal';
import {
  getInventoryItems,
  createInventoryItem,
  deleteInventoryItem,
  assignInventoryItem,
  returnInventoryItem,
} from '../../services/employeeService';
import {
  Laptop,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  Plus,
  RefreshCw,
  Search,
  Filter,
  AlertTriangle,
  ShieldAlert,
  FileText,
  User,
  Calendar,
  Layers,
  Check,
  ChevronRight,
  Eye,
  SlidersHorizontal,
  Boxes,
  Monitor,
  Mouse,
  Keyboard,
  Cpu,
  Package,
  Trash2,
  UserCheck,
  CheckSquare,
  X,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ItAdminPage() {
  const sessionUser = getStoredSession() || {};
  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' | 'inventory'

  // Tickets state
  const [tickets, setTickets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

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
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState('ALL'); // 'ALL' | 'in_stock' | 'assigned' | 'maintenance'
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('ALL');
  const [inventorySearch, setInventorySearch] = useState('');

  // Inventory Modals
  const [isAddAssetModalOpen, setIsAddAssetModalOpen] = useState(false);
  const [assigningItem, setAssigningItem] = useState(null);
  const [selectedAssigneeEmpId, setSelectedAssigneeEmpId] = useState('');

  const [newAssetForm, setNewAssetForm] = useState({
    name: '',
    category: 'Laptop',
    serialNumber: '',
    specifications: '',
    condition: 'Brand New',
    location: 'IT Storage Depot (HQ Makarba)',
  });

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

  const handleConfirmAssign = () => {
    if (!assigningItem) return;
    if (!selectedAssigneeEmpId) {
      toast.error('Please select an employee');
      return;
    }
    const emp = employees.find((e) => String(e.id) === String(selectedAssigneeEmpId));
    if (!emp) {
      toast.error('Selected employee not found');
      return;
    }
    assignInventoryItem(assigningItem.id, {
      id: emp.id,
      name: emp.name,
      email: emp.work_email || `${emp.name.toLowerCase().replace(/\s+/g, '.')}@latitudetechnolabs.org`,
    });
    toast.success(`${assigningItem.name} assigned to ${emp.name}!`);
    setAssigningItem(null);
    setSelectedAssigneeEmpId('');
    reloadInventory();
  };

  const inventoryMetrics = useMemo(() => {
    const total = inventoryItems.length;
    const inStock = inventoryItems.filter((i) => i.status === 'in_stock').length;
    const assigned = inventoryItems.filter((i) => i.status === 'assigned').length;
    const maintenance = inventoryItems.filter((i) => i.status === 'maintenance').length;
    return { total, inStock, assigned, maintenance };
  }, [inventoryItems]);

  const filteredInventory = useMemo(() => {
    return inventoryItems.filter((item) => {
      if (inventoryStatusFilter !== 'ALL' && item.status !== inventoryStatusFilter) {
        return false;
      }
      if (inventoryCategoryFilter !== 'ALL' && item.category !== inventoryCategoryFilter) {
        return false;
      }
      if (inventorySearch.trim()) {
        const q = inventorySearch.toLowerCase();
        const matchesName = (item.name || '').toLowerCase().includes(q);
        const matchesSn = (item.serialNumber || '').toLowerCase().includes(q);
        const matchesSpec = (item.specifications || '').toLowerCase().includes(q);
        const matchesEmp = item.assignedTo?.name?.toLowerCase().includes(q);
        const matchesLoc = (item.location || '').toLowerCase().includes(q);
        if (!matchesName && !matchesSn && !matchesSpec && !matchesEmp && !matchesLoc) {
          return false;
        }
      }
      return true;
    });
  }, [inventoryItems, inventoryStatusFilter, inventoryCategoryFilter, inventorySearch]);

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'Laptop':
        return <Laptop size={15} className="text-slate-800" />;
      case 'Mouse':
        return <Mouse size={15} className="text-slate-800" />;
      case 'Keyboard':
        return <Keyboard size={15} className="text-slate-800" />;
      case 'RAM Module':
        return <Cpu size={15} className="text-slate-800" />;
      case 'External Monitor':
        return <Monitor size={15} className="text-slate-800" />;
      default:
        return <Package size={15} className="text-slate-800" />;
    }
  };

  // Load all IT tickets and employees from Odoo 14
  const loadItData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch IT tickets
      // In Odoo, topic can be 'it_related', or issue HTML contains 'Department: IT'
      const rawTickets = await callOdooKw('employee.ticket', 'search_read', [[]], {
        fields: ['id', 'topic', 'user_id', 'issue', 'state', 'create_date', 'solve_date', 'write_date'],
        order: 'create_date desc',
      });

      // 2. Fetch employee list for assignment & lookup
      const emps = await callOdooKw('hr.employee', 'search_read', [[]], {
        fields: ['id', 'name', 'work_email', 'job_title', 'department_id'],
        order: 'name asc',
      });
      if (Array.isArray(emps)) setEmployees(emps);

      if (Array.isArray(rawTickets)) {
        // Filter and format IT-relevant tickets
        const itOnly = rawTickets
          .filter((t) => {
            const rawIssue = t.issue || '';
            const isItTopic = t.topic === 'it_related';
            const isItDept = /Department:<\/strong>\s*IT/i.test(rawIssue);
            const isItSubject = /hardware|laptop|monitor|mouse|keyboard|screen|wi-fi|wifi|lan|vpn|license|it\s+support/i.test(rawIssue);
            return isItTopic || isItDept || isItSubject;
          })
          .map((t) => {
            const rawIssue = t.issue || '';
            let subject = 'IT Support Ticket';
            let dept = 'IT';
            let category = 'General IT Support';
            let priority = 'Medium';
            let deviceTag = '';

            // Extract subject
            const h3Match = rawIssue.match(/<h3>(.*?)<\/h3>/i);
            if (h3Match && h3Match[1]) {
              subject = h3Match[1].replace(/<[^>]*>/g, '').trim();
            } else {
              subject = rawIssue.replace(/<[^>]*>/g, '').trim().slice(0, 60) || `IT Ticket #${t.id}`;
            }

            // Extract category & priority
            const catMatch = rawIssue.match(/Category:<\/strong>\s*([^|<]+)/i);
            if (catMatch && catMatch[1]) category = catMatch[1].trim();

            const priMatch = rawIssue.match(/Priority:<\/strong>\s*([^|<]+)/i);
            if (priMatch && priMatch[1]) priority = priMatch[1].trim();

            const deptMatch = rawIssue.match(/Department:<\/strong>\s*([^|<]+)/i);
            if (deptMatch && deptMatch[1]) dept = deptMatch[1].trim();

            const tagMatch = rawIssue.match(/Asset Tag:<\/strong>\s*([^|<]+)/i);
            if (tagMatch && tagMatch[1]) deviceTag = tagMatch[1].trim();

            // Extract Solution
            let solution = '';
            const solMatch =
              rawIssue.match(/Permanent Solution:?<\/h4>\s*<p>(.*?)<\/p>/is) ||
              rawIssue.match(/Solution:<\/strong>\s*([^|<]+)/i);
            if (solMatch && solMatch[1]) {
              solution = solMatch[1].replace(/<[^>]*>/g, '').trim();
            }

            // Extract Resolution Notes
            let resolutionNotes = '';
            const notesMatch = rawIssue.match(/Resolution Notes:<\/strong>\s*([^|<]+)/i);
            if (notesMatch && notesMatch[1]) {
              resolutionNotes = notesMatch[1].replace(/<[^>]*>/g, '').trim();
            }

            // Determine Status based on Lifecycle requirements:
            // 1. Closed: solution recorded or explicitly marked closed
            // 2. Resolved: state is 'solve' or marked resolved, but ticket remains open for verification
            // 3. Open: state is 'submit' or active
            let status = 'Open';
            if (/Status:\s*Closed/i.test(rawIssue) || /it-closed-solution/i.test(rawIssue) || solution) {
              status = 'Closed';
            } else if (/Status:\s*Resolved/i.test(rawIssue) || t.state === 'solve') {
              status = 'Resolved';
            } else {
              status = 'Open';
            }

            const uName = Array.isArray(t.user_id) ? t.user_id[1] : (sessionUser?.name || 'Employee');
            const createdDt = t.create_date
              ? new Date(t.create_date.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Recent';

            const updatedDt = t.write_date
              ? new Date(t.write_date.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : createdDt;

            return {
              id: `IT-${String(t.id).padStart(4, '0')}`,
              rawId: t.id,
              topic: t.topic,
              department: dept,
              category,
              priority,
              subject,
              description: rawIssue || '<p>No description provided</p>',
              requester: uName,
              email: '',
              deviceTag,
              createdDate: createdDt,
              updatedDate: updatedDt,
              solveDate: t.solve_date || null,
              status,
              solution,
              resolutionNotes,
              rawState: t.state,
            };
          });

        setTickets(itOnly);
      }
    } catch (err) {
      console.error('Failed to load IT tickets from Odoo:', err);
      toast.error('Failed to load IT tickets');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadItData();
  }, []);

  // Update Ticket Status & Lifecycle Action
  const handleUpdateTicketStatus = async ({
    rawId,
    action, // 'open' | 'resolve' | 'close'
    status,
    solution,
    resolutionNotes,
    technician,
  }) => {
    try {
      // In Odoo:
      // Open -> state: 'submit'
      // Resolve -> state: 'solve'
      // Close -> state: 'solve'
      const odooState = action === 'open' ? 'submit' : 'solve';

      // Read current issue HTML
      const existing = await callOdooKw('employee.ticket', 'read', [[rawId]], {
        fields: ['issue'],
      });
      let currentIssue = (existing && existing[0] && existing[0].issue) || '';

      // Strip previous status block
      currentIssue = currentIssue.replace(/<div class="it-status-block">[\s\S]*?<\/div>/gi, '');
      currentIssue = currentIssue.replace(/<div class="it-closed-solution">[\s\S]*?<\/div>/gi, '');

      const nowStr = new Date().toLocaleString('en-GB');
      let statusBlock = '';

      if (action === 'close') {
        statusBlock = `
          <div class="it-status-block" style="margin-top:16px;padding:12px;background:#ecfdf5;border:1px solid #10b981;border-radius:8px;">
            <p><strong>Status:</strong> Closed | <strong>Closed Date:</strong> ${nowStr} | <strong>Technician:</strong> ${technician}</p>
          </div>
          <div class="it-closed-solution" style="margin-top:12px;padding:12px;background:#f0fdf4;border-left:4px solid #16a34a;border-radius:4px;">
            <h4 style="margin:0 0 6px 0;color:#166534;">Permanent Solution:</h4>
            <p style="margin:0;color:#15803d;">${solution || 'Issue resolved and permanently closed.'}</p>
          </div>
        `;
      } else if (action === 'resolve') {
        statusBlock = `
          <div class="it-status-block" style="margin-top:16px;padding:12px;background:#fffbeb;border:1px solid #f59e0b;border-radius:8px;">
            <p><strong>Status:</strong> Resolved | <strong>Resolved Date:</strong> ${nowStr} | <strong>Technician:</strong> ${technician}</p>
            ${resolutionNotes ? `<p><strong>Resolution Notes:</strong> ${resolutionNotes}</p>` : ''}
            <p style="color:#b45309;font-size:12px;"><em>Note: Issue is resolved; ticket remains open for verification & monitoring.</em></p>
          </div>
        `;
      } else {
        // open
        statusBlock = `
          <div class="it-status-block" style="margin-top:16px;padding:12px;background:#f0f9ff;border:1px solid #0284c7;border-radius:8px;">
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

      await loadItData();
    } catch (err) {
      console.error('Failed to update ticket in Odoo:', err);
      throw err;
    }
  };

  // Quick Action Handler directly from table buttons
  const handleQuickAction = async (ticket, action) => {
    if (action === 'close') {
      // Open modal focusing on permanent solution input
      setSelectedTicket(ticket);
      setIsActionModalOpen(true);
      return;
    }

    try {
      await handleUpdateTicketStatus({
        rawId: ticket.rawId,
        action,
        status: action === 'resolve' ? 'Resolved' : 'Open',
        technician: sessionUser?.name || 'IT Administrator',
      });
      const msg =
        action === 'resolve'
          ? `Ticket ${ticket.id} marked as Resolved (ticket remains open for verification)`
          : `Ticket ${ticket.id} set to Open`;
      toast.success(msg);
    } catch (e) {
      toast.error('Failed to update ticket status');
    }
  };

  // Create New IT Ticket
  const handleCreateTicket = async (ticketData) => {
    const fullIssue = `<h3>${ticketData.subject}</h3><p><strong>Department:</strong> IT | <strong>Category:</strong> ${ticketData.category} | <strong>Priority:</strong> ${ticketData.priority}${ticketData.deviceAssetTag ? ` | <strong>Asset Tag:</strong> ${ticketData.deviceAssetTag}` : ''}${ticketData.employeeName ? ` | <strong>Target User:</strong> ${ticketData.employeeName}` : ''}</p><div>${ticketData.description}</div>`;

    await callOdooKw('employee.ticket', 'create', [
      {
        topic: 'it_related',
        issue: fullIssue,
        state: 'submit',
      },
    ]);

    await loadItData();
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
          <div className="bg-gradient-to-r from-[#DDEBF7] via-[#D6EAF8] to-[#EAECEE] rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white shadow-2xs flex items-center justify-center text-slate-800 shrink-0">
                <Laptop size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    IT Administration &amp; Helpdesk Workspace
                  </h1>
                  <span className="text-[11px] font-bold text-slate-700 bg-white/80 border border-slate-300 px-2.5 py-0.5 rounded-full">
                    Odoo 14 Live Sync
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl font-medium">
                  Centralized IT management: Review hardware, network, software &amp; workstation tickets with three lifecycle actions: <strong>Open</strong>, <strong>Resolve</strong> (open for verification), and <strong>Close</strong> (permanent solution).
                </p>
              </div>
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
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <Plus size={15} />
                <span>+ Raise IT Ticket</span>
              </button>
            </div>
          </div>

          {/* IT WORKSPACE NAVIGATION TABS */}
          <div className="bg-[#DDEBF7] rounded-2xl p-2 shadow-2xs border border-[#BDD7EE] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('tickets')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer ${
                  activeTab === 'tickets'
                    ? 'bg-slate-900 text-white font-bold shadow-xs'
                    : 'bg-white/85 hover:bg-white text-slate-800 font-semibold border border-slate-200/80'
                }`}
              >
                <Laptop size={15} />
                <span>IT Helpdesk &amp; Tickets</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                    activeTab === 'tickets' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800 font-bold'
                  }`}
                >
                  {tickets.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer ${
                  activeTab === 'inventory'
                    ? 'bg-slate-900 text-white font-bold shadow-xs'
                    : 'bg-white/85 hover:bg-white text-slate-800 font-semibold border border-slate-200/80'
                }`}
              >
                <Boxes size={15} />
                <span>Hardware &amp; Office Inventory</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                    activeTab === 'inventory' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800 font-bold'
                  }`}
                >
                  {inventoryItems.length}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {activeTab === 'tickets' ? (
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>+ Raise Ticket</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddAssetModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>+ Add Hardware Product</span>
                </button>
              )}
            </div>
          </div>

          {activeTab === 'tickets' ? (
            <>
              {/* TELEMETRY METRIC CARDS (4 Distinct Pastel Cards) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Total IT Tickets */}
                <div
                  onClick={() => setStatusFilter('ALL')}
                  className={`p-4 rounded-2xl bg-[#D6EAF8] border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                    statusFilter === 'ALL'
                      ? 'border-[#3498DB] ring-2 ring-[#3498DB]/30 font-black'
                      : 'border-[#AED6F1] hover:border-[#85C1E9]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black text-sky-950 uppercase tracking-wider">
                    <span>Total IT Tickets</span>
                    <Laptop size={16} className="text-sky-800" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-sky-950 mt-2">
                    {metrics.total}
                  </div>
                  <div className="text-[11px] text-sky-900 font-medium mt-1">All recorded IT incidents</div>
                </div>

                {/* 2. Open Tickets */}
                <div
                  onClick={() => setStatusFilter('Open')}
                  className={`p-4 rounded-2xl bg-[#FCF3CF] border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                    statusFilter === 'Open'
                      ? 'border-[#F1C40F] ring-2 ring-[#F1C40F]/40 font-black'
                      : 'border-[#F9E79F] hover:border-[#F7DC6F]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black text-amber-950 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-600 animate-pulse" />
                      Open Tickets
                    </span>
                    <Clock size={16} className="text-amber-800" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-amber-950 mt-2">
                    {metrics.open}
                  </div>
                  <div className="text-[11px] text-amber-900 font-medium mt-1">Active &amp; under investigation</div>
                </div>

                {/* 3. Resolved (Open) Tickets */}
                <div
                  onClick={() => setStatusFilter('Resolved')}
                  className={`p-4 rounded-2xl bg-[#E8DAEF] border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                    statusFilter === 'Resolved'
                      ? 'border-[#9B59B6] ring-2 ring-[#9B59B6]/30 font-black'
                      : 'border-[#D2B4DE] hover:border-[#BB8FCE]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black text-purple-950 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-purple-800" />
                      Resolved (Open)
                    </span>
                    <CheckCircle2 size={16} className="text-purple-800" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-purple-950 mt-2">
                    {metrics.resolved}
                  </div>
                  <div className="text-[11px] text-purple-900 font-medium mt-1">Solved, open for verification</div>
                </div>

                {/* 4. Permanently Closed Tickets */}
                <div
                  onClick={() => setStatusFilter('Closed')}
                  className={`p-4 rounded-2xl bg-[#D5F5E3] border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                    statusFilter === 'Closed'
                      ? 'border-[#2ECC71] ring-2 ring-[#2ECC71]/30 font-black'
                      : 'border-[#A9DFBF] hover:border-[#82E0AA]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black text-emerald-950 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <Lock size={14} className="text-emerald-800" />
                      Permanently Closed
                    </span>
                    <Lock size={16} className="text-emerald-800" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-950 mt-2">
                    {metrics.closed}
                  </div>
                  <div className="text-[11px] text-emerald-900 font-medium mt-1">Solution recorded &amp; sealed</div>
                </div>
              </div>

          {/* FILTER BAR - Active pill in dark color, inactive in light color */}
          <div className="bg-[#DDEBF7] rounded-2xl border border-[#BDD7EE] p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
                          <div className="w-7 h-7 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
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
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        {/* 1. Ticket ID & Subject */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                              {ticket.id}
                            </span>
                            <span className="text-xs font-bold text-slate-900 line-clamp-1">
                              {ticket.subject}
                            </span>
                          </div>
                          {ticket.solution && (
                            <div className="text-[11px] text-emerald-800 line-clamp-1 mt-1 font-medium flex items-center gap-1">
                              <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                              <span>Fix: {ticket.solution}</span>
                            </div>
                          )}
                          {ticket.resolutionNotes && !ticket.solution && (
                            <div className="text-[11px] text-amber-800 line-clamp-1 mt-1 font-medium flex items-center gap-1">
                              <Clock size={12} className="text-amber-600 shrink-0" />
                              <span>Notes: {ticket.resolutionNotes}</span>
                            </div>
                          )}
                        </td>

                        {/* 2. Requester */}
                        <td className="py-3.5 px-4 font-semibold text-slate-800">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                              {ticket.requester.slice(0, 2).toUpperCase()}
                            </div>
                            <span className="truncate">{ticket.requester}</span>
                          </div>
                        </td>

                        {/* 3. Category / Device */}
                        <td className="py-3.5 px-4 text-slate-600">
                          <div className="font-medium text-xs text-slate-800">{ticket.category}</div>
                          {ticket.deviceTag && (
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              Tag: {ticket.deviceTag}
                            </div>
                          )}
                        </td>

                        {/* 4. Priority */}
                        <td className="py-3.5 px-4">
                          {ticket.priority === 'Urgent' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <ShieldAlert size={12} /> Urgent
                            </span>
                          ) : ticket.priority === 'High' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              High
                            </span>
                          ) : ticket.priority === 'Medium' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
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
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-800 border border-emerald-300">
                              <Lock size={12} /> Closed
                            </span>
                          ) : ticket.status === 'Resolved' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-50 text-amber-800 border border-amber-300">
                              <CheckCircle2 size={12} /> Resolved (Open)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-sky-50 text-sky-800 border border-sky-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                              Open
                            </span>
                          )}
                        </td>

                        {/* 6. Timestamps */}
                        <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                          <div>Created: {ticket.createdDate}</div>
                        </td>

                        {/* 7. Action Controls: The Three Options + Inspect */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            {/* Quick Action: Open */}
                            <button
                              type="button"
                              title="Set ticket to Open (Active)"
                              onClick={() => handleQuickAction(ticket, 'open')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                ticket.status === 'Open'
                                  ? 'bg-sky-100 text-sky-800 border border-sky-300'
                                  : 'bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-800 border border-slate-200'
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
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : 'bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-800 border border-slate-200'
                              }`}
                            >
                              Resolve
                            </button>

                            {/* Quick Action: Close */}
                            <button
                              type="button"
                              title="Provide permanent solution and close ticket"
                              onClick={() => handleQuickAction(ticket, 'close')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                ticket.status === 'Closed'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200'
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
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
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
        /* HARDWARE & OFFICE PRODUCT INVENTORY VIEW */
        <div className="space-y-6">
          {/* 4 Inventory Telemetry Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Total Assets */}
            <div
              onClick={() => setInventoryStatusFilter('ALL')}
              className={`p-4 rounded-2xl bg-[#D6EAF8] border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                inventoryStatusFilter === 'ALL'
                  ? 'border-[#3498DB] ring-2 ring-[#3498DB]/30 font-black'
                  : 'border-[#AED6F1] hover:border-[#85C1E9]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-black text-sky-950 uppercase tracking-wider">
                <span>Total Hardware Assets</span>
                <Boxes size={16} className="text-sky-800" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-sky-950 mt-2">
                {inventoryMetrics.total}
              </div>
              <div className="text-[11px] text-sky-900 font-medium mt-1">Laptops, Mice, Keyboards, RAM, Displays</div>
            </div>

            {/* 2. Available in Stock */}
            <div
              onClick={() => setInventoryStatusFilter('in_stock')}
              className={`p-4 rounded-2xl bg-[#D5F5E3] border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                inventoryStatusFilter === 'in_stock'
                  ? 'border-[#2ECC71] ring-2 ring-[#2ECC71]/30 font-black'
                  : 'border-[#A9DFBF] hover:border-[#82E0AA]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-black text-emerald-950 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                  In Stock Available
                </span>
                <CheckCircle2 size={16} className="text-emerald-800" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-950 mt-2">
                {inventoryMetrics.inStock}
              </div>
              <div className="text-[11px] text-emerald-900 font-medium mt-1">Ready for immediate employee issue</div>
            </div>

            {/* 3. Assigned to Staff */}
            <div
              onClick={() => setInventoryStatusFilter('assigned')}
              className={`p-4 rounded-2xl bg-[#E8DAEF] border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                inventoryStatusFilter === 'assigned'
                  ? 'border-[#9B59B6] ring-2 ring-[#9B59B6]/30 font-black'
                  : 'border-[#D2B4DE] hover:border-[#BB8FCE]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-black text-purple-950 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <UserCheck size={14} className="text-purple-800" />
                  Assigned to Staff
                </span>
                <Laptop size={16} className="text-purple-800" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-purple-950 mt-2">
                {inventoryMetrics.assigned}
              </div>
              <div className="text-[11px] text-purple-900 font-medium mt-1">In active custody of employees</div>
            </div>

            {/* 4. Under Maintenance */}
            <div
              onClick={() => setInventoryStatusFilter('maintenance')}
              className={`p-4 rounded-2xl bg-[#FADBD8] border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                inventoryStatusFilter === 'maintenance'
                  ? 'border-[#E74C3C] ring-2 ring-[#E74C3C]/30 font-black'
                  : 'border-[#F5B7B1] hover:border-[#F1948A]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-black text-rose-950 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle size={14} className="text-rose-800" />
                  Under Maintenance
                </span>
                <Clock size={16} className="text-rose-800" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-rose-950 mt-2">
                {inventoryMetrics.maintenance}
              </div>
              <div className="text-[11px] text-rose-900 font-medium mt-1">Hardware servicing / repair</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-[#DDEBF7] rounded-2xl border border-[#BDD7EE] p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Status Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              {[
                { id: 'ALL', label: 'All Assets', count: inventoryMetrics.total },
                { id: 'in_stock', label: 'In Stock', count: inventoryMetrics.inStock },
                { id: 'assigned', label: 'Assigned', count: inventoryMetrics.assigned },
                { id: 'maintenance', label: 'Maintenance', count: inventoryMetrics.maintenance },
              ].map((pill) => {
                const isActive = inventoryStatusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setInventoryStatusFilter(pill.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-slate-900 text-white font-bold shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium'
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

            {/* Dropdown & Search & Add Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <select
                value={inventoryCategoryFilter}
                onChange={(e) => setInventoryCategoryFilter(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-hidden focus:bg-white"
              >
                <option value="ALL">All Categories</option>
                <option value="Laptop">Laptops</option>
                <option value="Mouse">Mice</option>
                <option value="Keyboard">Keyboards</option>
                <option value="RAM Module">RAM Modules</option>
                <option value="External Monitor">Monitors</option>
                <option value="Accessory">Accessories</option>
              </select>

              <div className="relative min-w-[240px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search hardware, serial, specs, employee..."
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 focus:outline-hidden focus:bg-white"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsAddAssetModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus size={14} />
                <span>+ Add Product</span>
              </button>
            </div>
          </div>

          {/* Hardware Inventory Table */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Hardware &amp; Office Inventory Directory ({filteredInventory.length})
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Manage office products, allocate devices during onboarding, track serial numbers, and process returns.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Product Name &amp; Category</th>
                    <th className="py-3 px-4">Serial Number / Asset Tag</th>
                    <th className="py-3 px-4">Specifications &amp; Condition</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Assigned To</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredInventory.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No hardware assets match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredInventory.map((item) => {
                      const isInStock = item.status === 'in_stock';
                      const isAssigned = item.status === 'assigned';
                      const isMaintenance = item.status === 'maintenance';

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                          {/* Product & Category */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                                {getCategoryIcon(item.category)}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900">{item.name}</div>
                                <div className="text-[11px] text-slate-500">{item.category}</div>
                              </div>
                            </div>
                          </td>

                          {/* Serial Number */}
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                            <span className="bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 text-[11px]">
                              {item.serialNumber}
                            </span>
                          </td>

                          {/* Specs & Condition */}
                          <td className="py-3.5 px-4">
                            <div className="text-slate-800 font-medium max-w-xs truncate">
                              {item.specifications}
                            </div>
                            <span className="inline-block mt-0.5 text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                              {item.condition}
                            </span>
                          </td>

                          {/* Status Badge */}
                          <td className="py-3.5 px-4">
                            {isInStock && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                In Stock
                              </span>
                            )}
                            {isAssigned && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                                <UserCheck size={12} />
                                Assigned
                              </span>
                            )}
                            {isMaintenance && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <AlertTriangle size={12} />
                                Maintenance
                              </span>
                            )}
                          </td>

                          {/* Assigned To */}
                          <td className="py-3.5 px-4">
                            {item.assignedTo ? (
                              <div>
                                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                  <User size={13} className="text-slate-500" />
                                  {item.assignedTo.name}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                                  {item.assignedTo.email}
                                </div>
                                {item.assignedDate && (
                                  <div className="text-[10px] text-slate-400 mt-0.5">
                                    Assigned: {item.assignedDate}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 font-medium italic">Unassigned (In Depot)</span>
                            )}
                          </td>

                          {/* Location */}
                          <td className="py-3.5 px-4 text-slate-600 font-medium">
                            {item.location}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {isInStock && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssigningItem(item);
                                    setSelectedAssigneeEmpId(employees[0]?.id ? String(employees[0].id) : '');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                                >
                                  <UserCheck size={13} />
                                  <span>Assign</span>
                                </button>
                              )}

                              {isAssigned && (
                                <button
                                  type="button"
                                  onClick={() => handleReturnAsset(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                                  title="Return item to IT stock"
                                >
                                  <RotateCcw size={13} />
                                  <span>Return</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleDeleteAsset(item)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 transition-colors cursor-pointer"
                                title="Delete Asset"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </main>
  </div>

  {/* ADD HARDWARE PRODUCT MODAL */}
  {isAddAssetModalOpen && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="bg-[#DDEBF7] p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white shadow-2xs flex items-center justify-center text-slate-800 font-bold">
              <Boxes size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Add IT Hardware Product</h3>
              <p className="text-xs text-slate-600">Register new office hardware asset into inventory</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsAddAssetModalOpen(false)}
            className="p-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreateAsset} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Product Category</label>
              <select
                value={newAssetForm.category}
                onChange={(e) => setNewAssetForm({ ...newAssetForm, category: e.target.value })}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white"
              >
                <option value="Laptop">Laptop (MacBook, ThinkPad, Dell)</option>
                <option value="Mouse">Mouse (Logitech MX, Dell)</option>
                <option value="Keyboard">Keyboard (Keychron, Mechanical)</option>
                <option value="RAM Module">RAM Module (Kingston, Crucial)</option>
                <option value="External Monitor">External Monitor (Dell, LG 4K)</option>
                <option value="Accessory">Accessory (Hub, Adapter, Headset)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Product Name</label>
              <input
                type="text"
                required
                placeholder="e.g. MacBook Pro M2 14-inch"
                value={newAssetForm.name}
                onChange={(e) => setNewAssetForm({ ...newAssetForm, name: e.target.value })}
                className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Serial Number / Tag</label>
              <input
                type="text"
                placeholder="e.g. SN-MBP-90214"
                value={newAssetForm.serialNumber}
                onChange={(e) => setNewAssetForm({ ...newAssetForm, serialNumber: e.target.value })}
                className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Physical Condition</label>
              <select
                value={newAssetForm.condition}
                onChange={(e) => setNewAssetForm({ ...newAssetForm, condition: e.target.value })}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white"
              >
                <option value="Brand New">Brand New</option>
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Refurbished">Refurbished</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Specifications</label>
            <input
              type="text"
              placeholder="e.g. Apple M2 Pro • 32GB Unified RAM • 512GB SSD"
              value={newAssetForm.specifications}
              onChange={(e) => setNewAssetForm({ ...newAssetForm, specifications: e.target.value })}
              className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Storage Location</label>
            <input
              type="text"
              placeholder="e.g. IT Storage Depot (HQ Makarba)"
              value={newAssetForm.location}
              onChange={(e) => setNewAssetForm({ ...newAssetForm, location: e.target.value })}
              className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white"
            />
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
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="bg-[#DDEBF7] p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white shadow-2xs flex items-center justify-center text-slate-800 font-bold">
              <UserCheck size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Assign Hardware Asset</h3>
              <p className="text-xs text-slate-600">Issue device custody to employee</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAssigningItem(null)}
            className="p-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 transition-colors cursor-pointer"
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
              className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:bg-white"
            >
              <option value="">-- Choose Employee --</option>
              {employees.map((emp) => (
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
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              Confirm Issue &amp; Custody
            </button>
          </div>
        </div>
      </div>
    </div>
  )}

      {/* IT TICKET ACTION MODAL (Open / Resolve / Close + Solution entry) */}
      {isActionModalOpen && selectedTicket && (
        <ItTicketActionModal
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
