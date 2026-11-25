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
import { getStoredNotifications } from '../../services/notificationService';
import {
  Laptop,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  Plus,
  RefreshCw,
  Search,
  AlertTriangle,
  ShieldAlert,
  User,
  Eye,
  Boxes,
  Monitor,
  Mouse,
  Keyboard,
  Cpu,
  Package,
  Trash2,
  UserCheck,
  X,
  Headphones,
  Tag,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';

const IT_TICKETS_KEY = 'latitude_it_tickets_v1';

const DEFAULT_IT_TICKETS = [
  {
    id: 'IT-0004',
    rawId: 4,
    topic: 'it_related',
    department: 'IT Support',
    category: 'Laptop Hardware & Repair Issue',
    priority: 'Medium',
    subject: 'Upgrade MacBook RAM & Performance Check',
    description: '<p>Developer requesting hardware performance diagnostic and internal thermal paste cleaning for MacBook Pro M2.</p>',
    requester: 'Rahul Desai (employee)',
    email: 'employee@gmail.com',
    deviceTag: 'MBP-M2-9921',
    createdDate: '19 Nov 2026',
    updatedDate: '24 Nov 2026',
    solveDate: null,
    status: 'Open',
    solution: '',
    resolutionNotes: '',
    rawState: 'submit',
  },
  {
    id: 'IT-0003',
    rawId: 3,
    topic: 'it_related',
    department: 'IT Support',
    category: 'External Monitor & Peripherals',
    priority: 'High',
    subject: 'Dell UltraSharp 27" Display Flickering over Type-C',
    description: '<p>External monitor intermittently goes dark when connecting through Thunderbolt dock on Workstation Desk 14B.</p>',
    requester: 'Sameer Khan (pm)',
    email: 'pm@gmail.com',
    deviceTag: 'MON-DELL-4410',
    createdDate: '18 Nov 2026',
    updatedDate: '22 Nov 2026',
    solveDate: '2026-11-22T10:00:00Z',
    status: 'Resolved',
    solution: '',
    resolutionNotes: 'Replaced USB-C Thunderbolt cable and updated monitor firmware. Under 48h monitoring.',
    rawState: 'solve',
  },
  {
    id: 'IT-0002',
    rawId: 2,
    topic: 'it_related',
    department: 'IT Support',
    category: 'Office Wi-Fi & LAN Network',
    priority: 'Urgent',
    subject: '5GHz Office Wi-Fi Dropping connection in Engineering Bay',
    description: '<p>All developers in Bay 4B experiencing packet loss and high latency during daily standup Google Meet calls.</p>',
    requester: 'Rohan Verma (devops)',
    email: 'devops@gmail.com',
    deviceTag: 'NET-AP-HQ02',
    createdDate: '15 Nov 2026',
    updatedDate: '16 Nov 2026',
    solveDate: '2026-11-16T14:30:00Z',
    status: 'Closed',
    solution: 'Rebooted Cisco access point in Bay 4, assigned dedicated 80MHz channel, and verified zero packet loss.',
    resolutionNotes: 'Access point rebooted and channels segregated.',
    rawState: 'done',
  },
];

function getStoredItTickets() {
  try {
    const raw = localStorage.getItem(IT_TICKETS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_IT_TICKETS;
}

function saveStoredItTickets(tickets) {
  try {
    localStorage.setItem(IT_TICKETS_KEY, JSON.stringify(tickets));
  } catch {}
}

export default function ItAdminPage() {
  const sessionUser = getStoredSession() || {};
  const isItOfficer = sessionUser?.role === 'it_officer';
  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' | 'inventory'

  // Tickets state
  const [tickets, setTickets] = useState(() => getStoredItTickets());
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
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState('ALL'); // 'ALL' | 'in_stock' | 'assigned'
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('Monitor'); // Default: Screens first as requested!
  const [inventoryLaptopFilter, setInventoryLaptopFilter] = useState('ALL'); // 'ALL' | 'macbook' | 'windows'
  const [inventorySearch, setInventorySearch] = useState('');
  const [hardwareAlerts, setHardwareAlerts] = useState(() =>
    getStoredNotifications().filter((n) => n.type === 'it_hardware')
  );

  useEffect(() => {
    const handleUpdate = () => {
      setHardwareAlerts(getStoredNotifications().filter((n) => n.type === 'it_hardware'));
    };
    window.addEventListener('latitude_notification_update', handleUpdate);
    return () => window.removeEventListener('latitude_notification_update', handleUpdate);
  }, []);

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

  const effectiveEmployees = useMemo(() => {
    if (employees.length > 0) return employees;
    return [
      { id: 3, name: 'Aryan Patel', work_email: 'aryan.p@latitudetechnolabs.org', job_title: 'Fullstack Software Engineer' },
      { id: 101, name: 'Aarav Sharma', work_email: 'aarav.sharma@latitudetechnolabs.org', job_title: 'Fullstack Software Engineer' },
      { id: 102, name: 'Priya Mehta', work_email: 'priya.mehta@latitudetechnolabs.org', job_title: 'UI/UX Product Designer' },
      { id: 103, name: 'Rohan Joshi', work_email: 'rohan.joshi@latitudetechnolabs.org', job_title: 'DevOps & Cloud Engineer' },
    ];
  }, [employees]);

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

  // 3 Primary Status Categories: All, In Stock, Assigned
  const inventoryMetrics = useMemo(() => {
    const total = inventoryItems.length;
    const inStock = inventoryItems.filter((i) => i.status === 'in_stock').length;
    const assigned = inventoryItems.filter((i) => i.status === 'assigned').length;
    return { total, inStock, assigned };
  }, [inventoryItems]);

  // Per-category detailed stats: Total, Available in Stock, and Given to Persons
  const categoryStats = useMemo(() => {
    const stats = {
      Monitor: { total: 0, inStock: 0, assigned: 0 },
      Laptop: { total: 0, inStock: 0, assigned: 0, macbook: 0, windows: 0 },
      Mouse: { total: 0, inStock: 0, assigned: 0 },
      Headphones: { total: 0, inStock: 0, assigned: 0 },
      Keyboard: { total: 0, inStock: 0, assigned: 0 },
      RAM: { total: 0, inStock: 0, assigned: 0 },
      Accessory: { total: 0, inStock: 0, assigned: 0 },
      ALL: { total: inventoryItems.length, inStock: 0, assigned: 0 },
    };

    inventoryItems.forEach((item) => {
      const cat = item.category === 'External Monitor' ? 'Monitor' : item.category === 'RAM Module' ? 'RAM' : item.category;
      if (stats[cat]) {
        stats[cat].total++;
        if (item.status === 'in_stock') {
          stats[cat].inStock++;
          stats.ALL.inStock++;
        } else if (item.status === 'assigned') {
          stats[cat].assigned++;
          stats.ALL.assigned++;
        }
      }
      if (item.category === 'Laptop') {
        const isMac = (item.name || '').toLowerCase().includes('macbook') || item.subCategory === 'MacBook';
        if (isMac) stats.Laptop.macbook++;
        else stats.Laptop.windows++;
      }
    });

    return stats;
  }, [inventoryItems]);

  // Dynamic metrics reflecting currently selected category (which is available vs which is given to person)
  const selectedCategoryMetrics = useMemo(() => {
    const itemsInCat = inventoryItems.filter((item) => {
      if (inventoryCategoryFilter === 'ALL') return true;
      const itemCat = item.category === 'External Monitor' ? 'Monitor' : item.category === 'RAM Module' ? 'RAM' : item.category;
      if (itemCat !== inventoryCategoryFilter && item.category !== inventoryCategoryFilter) return false;
      if (inventoryCategoryFilter === 'Laptop' && inventoryLaptopFilter !== 'ALL') {
        const isMac = (item.name || '').toLowerCase().includes('macbook') || item.subCategory === 'MacBook';
        if (inventoryLaptopFilter === 'macbook' && !isMac) return false;
        if (inventoryLaptopFilter === 'windows' && isMac) return false;
      }
      return true;
    });

    const total = itemsInCat.length;
    const inStock = itemsInCat.filter((i) => i.status === 'in_stock').length;
    const assigned = itemsInCat.filter((i) => i.status === 'assigned').length;
    return { total, inStock, assigned };
  }, [inventoryItems, inventoryCategoryFilter, inventoryLaptopFilter]);

  const currentCategoryLabel = useMemo(() => {
    switch (inventoryCategoryFilter) {
      case 'Monitor': return 'Screens & Displays';
      case 'Laptop': return 'Laptops';
      case 'Mouse': return 'Mouse';
      case 'Headphones': return 'Headphones';
      case 'Keyboard': return 'Keyboards';
      case 'RAM': return 'RAM Modules';
      case 'Accessory': return 'Accessories & Docks';
      default: return 'Hardware Inventory';
    }
  }, [inventoryCategoryFilter]);

  const filteredInventory = useMemo(() => {
    return inventoryItems.filter((item) => {
      // 1. Status Filter: ALL | in_stock | assigned
      if (inventoryStatusFilter !== 'ALL' && item.status !== inventoryStatusFilter) {
        return false;
      }

      // 2. Category Filter
      if (inventoryCategoryFilter !== 'ALL') {
        const itemCat = item.category === 'External Monitor' ? 'Monitor' : item.category === 'RAM Module' ? 'RAM' : item.category;
        if (itemCat !== inventoryCategoryFilter && item.category !== inventoryCategoryFilter) {
          return false;
        }

        // Sub-filter for Laptops (MacBook vs Windows)
        if ((item.category === 'Laptop' || inventoryCategoryFilter === 'Laptop') && inventoryLaptopFilter !== 'ALL') {
          const isMac = (item.name || '').toLowerCase().includes('macbook') || item.subCategory === 'MacBook';
          if (inventoryLaptopFilter === 'macbook' && !isMac) return false;
          if (inventoryLaptopFilter === 'windows' && isMac) return false;
        }
      }

      // 3. Search query
      if (inventorySearch.trim()) {
        const q = inventorySearch.toLowerCase();
        const matchesName = (item.name || '').toLowerCase().includes(q);
        const matchesSn = (item.serialNumber || '').toLowerCase().includes(q);
        const matchesSpec = (item.specifications || '').toLowerCase().includes(q);
        // Only check assignedTo when item is actually assigned
        const matchesEmp = item.status === 'assigned' && item.assignedTo?.name?.toLowerCase().includes(q);
        const matchesLoc = (item.location || '').toLowerCase().includes(q);
        if (!matchesName && !matchesSn && !matchesSpec && !matchesEmp && !matchesLoc) {
          return false;
        }
      }
      return true;
    });
  }, [inventoryItems, inventoryStatusFilter, inventoryCategoryFilter, inventoryLaptopFilter, inventorySearch]);

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'Laptop':
        return <Laptop size={15} className="text-slate-800" />;
      case 'Mouse':
        return <Mouse size={15} className="text-slate-800" />;
      case 'Keyboard':
        return <Keyboard size={15} className="text-slate-800" />;
      case 'Headphones':
        return <Headphones size={15} className="text-slate-800" />;
      case 'RAM Module':
      case 'RAM':
        return <Cpu size={15} className="text-slate-800" />;
      case 'External Monitor':
      case 'Monitor':
      case 'Screen':
        return <Monitor size={15} className="text-slate-800" />;
      default:
        return <Package size={15} className="text-slate-800" />;
    }
  };

  // Load all IT tickets and employees from Odoo 14 with persistent local cache fallback
  const loadItData = async () => {
    setIsLoading(true);
    let loadedFromOdoo = false;
    try {
      // 1. Fetch IT tickets
      const rawTickets = await callOdooKw('employee.ticket', 'search_read', [[]], {
        fields: ['id', 'topic', 'user_id', 'issue', 'state', 'create_date', 'solve_date', 'write_date'],
        order: 'create_date desc',
      });

      // 2. Fetch employee list for assignment & lookup
      try {
        const emps = await callOdooKw('hr.employee', 'search_read', [[]], {
          fields: ['id', 'name', 'work_email', 'job_title', 'department_id'],
          order: 'name asc',
        });
        if (Array.isArray(emps) && emps.length > 0) setEmployees(emps);
      } catch {
        // ignore employee fetch error
      }

      if (Array.isArray(rawTickets) && rawTickets.length > 0) {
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

        if (itOnly.length > 0) {
          const currentLocal = getStoredItTickets();
          const mergedMap = new Map();
          currentLocal.forEach((tk) => mergedMap.set(tk.id, tk));
          itOnly.forEach((tk) => mergedMap.set(tk.id, tk));
          const mergedList = Array.from(mergedMap.values());
          setTickets(mergedList);
          saveStoredItTickets(mergedList);
          loadedFromOdoo = true;
        }
      }
    } catch (err) {
      console.warn('Odoo ticket fetch fallback to local storage cache:', err);
    } finally {
      if (!loadedFromOdoo) {
        setTickets(getStoredItTickets());
      }
      setIsLoading(false);
      toast.success('All IT tickets reloaded');
    }
  };

  useEffect(() => {
    loadItData();
  }, []);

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
        }
      } catch (backendErr) {
        console.warn('Odoo ticket write fallback to local state:', backendErr);
      }

      setTickets((prev) => {
        const updated = prev.map((t) => {
          if ((rawId && t.rawId === rawId) || (ticketId && t.id === ticketId)) {
            return {
              ...t,
              status,
              solution: solution !== undefined ? solution : t.solution,
              resolutionNotes: resolutionNotes !== undefined ? resolutionNotes : t.resolutionNotes,
              updatedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
            };
          }
          return t;
        });
        saveStoredItTickets(updated);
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
    } catch (e) {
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
      saveStoredItTickets(updated);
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
                        <td
                          className="py-3.5 px-4 cursor-pointer group/cell"
                          title="Click to view full ticket details and lifecycle actions"
                          onClick={() => {
                            setSelectedTicket(ticket);
                            setIsActionModalOpen(true);
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 whitespace-nowrap shrink-0 shadow-2xs group-hover/cell:border-indigo-300">
                              {ticket.id}
                            </span>
                            <span className="text-xs font-bold text-slate-900 line-clamp-1 group-hover/cell:text-indigo-600 transition-colors">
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
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-pointer'
                                  : 'bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 cursor-pointer'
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
                              className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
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
          {/* New Joiner Hardware Allocation Alerts Banner */}
          {hardwareAlerts.length > 0 && (
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-sky-50 via-indigo-50/40 to-white border border-sky-200/90 shadow-2xs space-y-3 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Laptop size={17} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      <span>Pending IT Hardware Handover Requests ({hardwareAlerts.length})</span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-sky-200 text-sky-800 border border-sky-300">
                        HR Onboarding Alert
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-600 font-medium">
                      New employees onboarded awaiting device allocation from available IT stock.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInventoryStatusFilter('in_stock')}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <span>Filter Available In-Stock Devices</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                {hardwareAlerts.slice(0, 2).map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3.5 rounded-2xl bg-white border border-sky-100 shadow-2xs flex items-start gap-2.5 text-xs"
                  >
                    <div className="w-2 h-2 rounded-full bg-sky-500 mt-1.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900">{alert.title}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">{alert.message}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 1. Category-First Showcase Strip */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Boxes size={16} className="text-indigo-600" />
                  <span>Hardware Product Categories</span>
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Browse company hardware assets by office equipment category
                </p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-xl border border-slate-200 self-start sm:self-auto">
                {inventoryItems.length} Total Inventory Units
              </span>
            </div>

            {/* Category Cards Carousel / Grid: First Screens, then Laptops, then Mouse, then Headphones */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {[
                { id: 'Monitor', label: 'Screens', icon: Monitor, count: categoryStats.Monitor?.total || 0, sub: `${categoryStats.Monitor?.inStock || 0} Stock • ${categoryStats.Monitor?.assigned || 0} Given` },
                { id: 'Laptop', label: 'Laptops', icon: Laptop, count: categoryStats.Laptop?.total || 0, sub: `${categoryStats.Laptop?.inStock || 0} Stock • ${categoryStats.Laptop?.assigned || 0} Given` },
                { id: 'Mouse', label: 'Mouse', icon: Mouse, count: categoryStats.Mouse?.total || 0, sub: `${categoryStats.Mouse?.inStock || 0} Stock • ${categoryStats.Mouse?.assigned || 0} Given` },
                { id: 'Headphones', label: 'Headphones', icon: Headphones, count: categoryStats.Headphones?.total || 0, sub: `${categoryStats.Headphones?.inStock || 0} Stock • ${categoryStats.Headphones?.assigned || 0} Given` },
                { id: 'Keyboard', label: 'Keyboards', icon: Keyboard, count: categoryStats.Keyboard?.total || 0, sub: `${categoryStats.Keyboard?.inStock || 0} Stock • ${categoryStats.Keyboard?.assigned || 0} Given` },
                { id: 'RAM', label: 'RAM Modules', icon: Cpu, count: categoryStats.RAM?.total || 0, sub: `${categoryStats.RAM?.inStock || 0} Stock • ${categoryStats.RAM?.assigned || 0} Given` },
                { id: 'Accessory', label: 'Accessories', icon: Package, count: categoryStats.Accessory?.total || 0, sub: `${categoryStats.Accessory?.inStock || 0} Stock • ${categoryStats.Accessory?.assigned || 0} Given` },
                { id: 'ALL', label: 'All Products', icon: Boxes, count: categoryStats.ALL?.total || 0, sub: `${categoryStats.ALL?.inStock || 0} Stock • ${categoryStats.ALL?.assigned || 0} Given` },
              ].map((cat) => {
                const isSelected = inventoryCategoryFilter === cat.id;
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setInventoryCategoryFilter(cat.id);
                      if (cat.id !== 'Laptop') setInventoryLaptopFilter('ALL');
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm ring-2 ring-slate-900/20'
                        : 'bg-slate-50/70 hover:bg-slate-100/80 text-slate-700 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-white text-slate-700 shadow-2xs border border-slate-200/60'
                        }`}
                      >
                        <Icon size={14} />
                      </div>
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.2 rounded-md ${
                          isSelected ? 'bg-white text-slate-900' : 'bg-slate-200/80 text-slate-800'
                        }`}
                      >
                        {cat.count}
                      </span>
                    </div>
                    <div>
                      <div className={`text-xs font-bold leading-tight ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                        {cat.label}
                      </div>
                      <div className={`text-[9.5px] mt-0.5 truncate ${isSelected ? 'text-slate-300' : 'text-slate-600 font-semibold'}`}>
                        {cat.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Sub-Filter for MacBooks under Laptop category */}
            {(inventoryCategoryFilter === 'Laptop' || inventoryCategoryFilter === 'ALL') && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 animate-in fade-in duration-150">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Laptop size={14} className="text-slate-500" />
                    <span>Laptop Category Filter:</span>
                  </span>
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        if (inventoryCategoryFilter !== 'Laptop') setInventoryCategoryFilter('Laptop');
                        setInventoryLaptopFilter('ALL');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        inventoryCategoryFilter === 'Laptop' && inventoryLaptopFilter === 'ALL'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                      }`}
                    >
                      All Laptops ({categoryStats.Laptop?.total || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInventoryCategoryFilter('Laptop');
                        setInventoryLaptopFilter('macbook');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        inventoryCategoryFilter === 'Laptop' && inventoryLaptopFilter === 'macbook'
                          ? 'bg-indigo-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                      }`}
                    >
                      <span> Apple MacBooks ({categoryStats.Laptop?.macbook || 0})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInventoryCategoryFilter('Laptop');
                        setInventoryLaptopFilter('windows');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        inventoryCategoryFilter === 'Laptop' && inventoryLaptopFilter === 'windows'
                          ? 'bg-sky-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                      }`}
                    >
                      <span>💻 Windows Laptops ({categoryStats.Laptop?.windows || 0})</span>
                    </button>
                  </div>
                </div>
                {inventoryCategoryFilter === 'Laptop' && inventoryLaptopFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setInventoryLaptopFilter('ALL')}
                    className="text-xs text-indigo-700 font-bold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <RotateCcw size={12} />
                    <span>Reset Laptop Filter</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 2. Three Primary Status Metrics Cards (Dynamically scoped to selected category) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: All Items */}
            <div
              onClick={() => setInventoryStatusFilter('ALL')}
              className={`p-5 rounded-3xl border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                inventoryStatusFilter === 'ALL'
                  ? 'bg-[#EBF5FB] border-[#2980B9] ring-2 ring-[#2980B9]/30 shadow-md'
                  : 'bg-[#D6EAF8]/70 border-[#AED6F1] hover:border-[#85C1E9]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-black text-sky-950 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Boxes size={16} className="text-sky-800" />
                  <span>1. All {currentCategoryLabel}</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-200/80 text-sky-900 font-black border border-sky-300">
                  Total Units
                </span>
              </div>
              <div className="text-3xl sm:text-4xl font-black text-sky-950 mt-3">
                {selectedCategoryMetrics.total}
              </div>
              <div className="text-xs text-sky-900 font-semibold mt-1">
                Complete list of registered {currentCategoryLabel.toLowerCase()} ({selectedCategoryMetrics.inStock} in stock, {selectedCategoryMetrics.assigned} given to persons)
              </div>
            </div>

            {/* Card 2: In Stock Available */}
            <div
              onClick={() => setInventoryStatusFilter('in_stock')}
              className={`p-5 rounded-3xl border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                inventoryStatusFilter === 'in_stock'
                  ? 'bg-[#E8F8F5] border-[#27AE60] ring-2 ring-[#27AE60]/30 shadow-md'
                  : 'bg-[#D5F5E3]/70 border-[#A9DFBF] hover:border-[#82E0AA]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-black text-emerald-950 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
                  <span>2. Available In Stock</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-950 font-black border border-emerald-300">
                  Ready to Assign
                </span>
              </div>
              <div className="text-3xl sm:text-4xl font-black text-emerald-950 mt-3">
                {selectedCategoryMetrics.inStock}
              </div>
              <div className="text-xs text-emerald-900 font-semibold mt-1">
                {currentCategoryLabel} currently in IT storage depot ready for immediate employee assignment
              </div>
            </div>

            {/* Card 3: Given to Persons */}
            <div
              onClick={() => setInventoryStatusFilter('assigned')}
              className={`p-5 rounded-3xl border transition-all cursor-pointer shadow-2xs flex flex-col justify-between ${
                inventoryStatusFilter === 'assigned'
                  ? 'bg-[#F4ECF7] border-[#8E44AD] ring-2 ring-[#8E44AD]/30 shadow-md'
                  : 'bg-[#E8DAEF]/70 border-[#D2B4DE] hover:border-[#BB8FCE]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-black text-purple-950 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <UserCheck size={16} className="text-purple-800" />
                  <span>3. Given to Persons</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-200/80 text-purple-950 font-black border border-purple-300">
                  Taken by Staff
                </span>
              </div>
              <div className="text-3xl sm:text-4xl font-black text-purple-950 mt-3">
                {selectedCategoryMetrics.assigned}
              </div>
              <div className="text-xs text-purple-900 font-semibold mt-1">
                {currentCategoryLabel} currently assigned and given to company personnel
              </div>
            </div>
          </div>

          {/* 3. Action & Filter Bar */}
          <div className="bg-[#DDEBF7] rounded-2xl border border-[#BDD7EE] p-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Status Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              {[
                { id: 'ALL', label: `All ${currentCategoryLabel}`, count: selectedCategoryMetrics.total },
                { id: 'in_stock', label: 'Available In Stock', count: selectedCategoryMetrics.inStock },
                { id: 'assigned', label: 'Given to Persons', count: selectedCategoryMetrics.assigned },
              ].map((pill) => {
                const isActive = inventoryStatusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setInventoryStatusFilter(pill.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      isActive
                        ? 'bg-slate-900 text-white font-bold shadow-xs'
                        : 'bg-white/90 hover:bg-white text-slate-800 font-semibold border border-slate-200/80'
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-md font-black ${
                        isActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-800'
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search & Add Product */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative min-w-[260px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search product, serial number, specs..."
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  className="w-full text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-xl pl-8 pr-7 py-2 focus:outline-hidden focus:border-indigo-500 shadow-2xs"
                />
                {inventorySearch && (
                  <button
                    type="button"
                    onClick={() => setInventorySearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5"
                  >
                    <X size={13} />
                  </button>
                )}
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

          {/* 4. Hardware Inventory Directory Table */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/40">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span>
                    {inventoryStatusFilter === 'in_stock'
                      ? `Available In Stock: ${currentCategoryLabel}`
                      : inventoryStatusFilter === 'assigned'
                      ? `Given to Persons: ${currentCategoryLabel}`
                      : `All ${currentCategoryLabel} Directory`}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {filteredInventory.length} {filteredInventory.length === 1 ? 'Unit' : 'Units'}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {inventoryStatusFilter === 'in_stock'
                    ? `${currentCategoryLabel} currently stored in IT depot ready to be assigned. (No employee assignment)`
                    : inventoryStatusFilter === 'assigned'
                    ? `${currentCategoryLabel} currently assigned to and in custody of employees.`
                    : `Complete list of ${currentCategoryLabel.toLowerCase()} (${selectedCategoryMetrics.inStock} Available in Stock, ${selectedCategoryMetrics.assigned} Given to Persons).`}
                </p>
              </div>

              {/* Reset Filters pill if any filter active */}
              {(inventoryStatusFilter !== 'ALL' || inventoryCategoryFilter !== 'ALL' || inventorySearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setInventoryStatusFilter('ALL');
                    setInventoryCategoryFilter('ALL');
                    setInventoryLaptopFilter('ALL');
                    setInventorySearch('');
                  }}
                  className="text-xs text-indigo-700 font-bold hover:underline cursor-pointer flex items-center gap-1 self-start sm:self-auto"
                >
                  <RotateCcw size={12} />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[1320px]">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3.5 px-4 min-w-[340px]">Product Name &amp; Category</th>
                    <th className="py-3.5 px-4 min-w-[190px] w-[190px]">Serial Number / Tag</th>
                    <th className="py-3.5 px-4 min-w-[320px]">Specifications &amp; Condition</th>
                    {/* In stock view does NOT show "Assigned To" */}
                    {inventoryStatusFilter === 'in_stock' ? (
                      <>
                        <th className="py-3.5 px-4 min-w-[200px]">Storage Depot Location</th>
                        <th className="py-3.5 px-4 min-w-[200px]">Stock Availability</th>
                      </>
                    ) : inventoryStatusFilter === 'assigned' ? (
                      <>
                        <th className="py-3.5 px-4 min-w-[240px]">Given to Person (Employee)</th>
                        <th className="py-3.5 px-4 min-w-[190px]">Handover Date &amp; Desk</th>
                      </>
                    ) : (
                      <>
                        <th className="py-3.5 px-4 min-w-[160px]">Current Status</th>
                        <th className="py-3.5 px-4 min-w-[240px]">Custody / Storage Depot</th>
                      </>
                    )}
                    <th className="py-3.5 px-4 text-right min-w-[160px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredInventory.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-14 text-center text-slate-400">
                        <Boxes size={32} className="mx-auto mb-2 text-slate-300" />
                        <p className="font-bold text-slate-700 text-sm">No hardware products match criteria</p>
                        <p className="text-xs text-slate-500 mt-0.5">Try adjusting status or category filters above.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredInventory.map((item) => {
                      const isInStock = item.status === 'in_stock';
                      const isAssigned = item.status === 'assigned';

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* 1. Product Name & Category */}
                          <td className="py-4 px-4 min-w-[340px] max-w-[420px] align-top">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs text-slate-800 mt-0.5">
                                {getCategoryIcon(item.category)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-slate-900 text-sm leading-snug">
                                    {item.name}
                                  </span>
                                  {(item.name || '').toLowerCase().includes('macbook') && (
                                    <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                                       Apple Silicon
                                    </span>
                                  )}
                                  {(item.name || '').toLowerCase().includes('dell') && (
                                    <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                                      Dell
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 font-semibold mt-1 flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold">
                                    {item.category === 'External Monitor' ? 'Screen / Monitor' : item.category}
                                  </span>
                                  {item.subCategory && (
                                    <span className="text-[10px] text-slate-400 font-medium">
                                      • {item.subCategory}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 2. Serial Number / Tag (Single unbroken line) */}
                          <td className="py-4 px-4 whitespace-nowrap min-w-[190px] w-[190px] align-top">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-100 font-mono font-bold text-slate-800 text-xs tracking-wider whitespace-nowrap select-all shadow-2xs">
                              <Tag size={12} className="text-slate-500 shrink-0" />
                              <span className="whitespace-nowrap">{item.serialNumber}</span>
                            </div>
                          </td>

                          {/* 3. Specifications & Condition */}
                          <td className="py-4 px-4 min-w-[320px] max-w-md align-top">
                            <div className="text-slate-800 font-medium text-xs leading-relaxed" title={item.specifications}>
                              {item.specifications || 'Standard specifications'}
                            </div>
                            <div className="mt-1.5 flex items-center gap-1.5">
                              <span
                                className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                  item.condition === 'Brand New'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : item.condition === 'Excellent'
                                    ? 'bg-sky-50 text-sky-800 border-sky-200'
                                    : item.condition === 'Good'
                                    ? 'bg-slate-100 text-slate-700 border-slate-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                Condition: {item.condition || 'Good'}
                              </span>
                            </div>
                          </td>

                          {/* 4 & 5. STATUS-SPECIFIC COLUMNS */}
                          {inventoryStatusFilter === 'in_stock' ? (
                            <>
                              {/* Storage Location in Depot */}
                              <td className="py-4 px-4 whitespace-nowrap min-w-[200px] align-top">
                                <div className="font-semibold text-slate-800 text-xs flex items-center gap-1.5">
                                  <Boxes size={14} className="text-emerald-700 shrink-0" />
                                  <span>{item.location || 'IT Storage Depot (HQ)'}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                                  Physical Depot Storage
                                </div>
                              </td>

                              {/* Availability Badge */}
                              <td className="py-4 px-4 whitespace-nowrap min-w-[200px] align-top">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-950 border border-emerald-300 shadow-2xs">
                                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse shrink-0" />
                                  <span>Available in Stock</span>
                                </span>
                                <div className="text-[10px] text-emerald-800 font-semibold mt-1">
                                  Ready for immediate assignment
                                </div>
                              </td>
                            </>
                          ) : inventoryStatusFilter === 'assigned' ? (
                            <>
                              {/* Given to Person (Employee) */}
                              <td className="py-4 px-4 min-w-[240px] align-top">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-900 font-bold text-xs flex items-center justify-center shrink-0 border border-purple-200 shadow-2xs">
                                    {(item.assignedTo?.name || 'EM').slice(0, 2).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-900 text-xs leading-snug flex items-center gap-1">
                                      <span>{item.assignedTo?.name || 'Assigned Staff'}</span>
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate max-w-[190px]">
                                      {item.assignedTo?.email || 'employee@latitudetechnolabs.org'}
                                    </div>
                                    {item.assignedTo?.department && (
                                      <div className="text-[10px] text-purple-700 font-medium mt-0.5">
                                        {item.assignedTo.department}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>

                              {/* Handover Date & Workstation */}
                              <td className="py-4 px-4 whitespace-nowrap min-w-[190px] align-top">
                                <div className="text-slate-800 font-semibold text-xs flex items-center gap-1">
                                  <Calendar size={12} className="text-slate-400 shrink-0" />
                                  <span>{item.assignedDate || 'Active Custody'}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                                  {item.location || 'Employee Workstation Desk'}
                                </div>
                              </td>
                            </>
                          ) : (
                            <>
                              {/* Status Badge in ALL view */}
                              <td className="py-4 px-4 whitespace-nowrap min-w-[160px] align-top">
                                {isInStock ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-950 border border-emerald-300">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse shrink-0" />
                                    <span>Available In Stock</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 text-purple-950 border border-purple-300">
                                    <UserCheck size={12} className="text-purple-800 shrink-0" />
                                    <span>Given to Person</span>
                                  </span>
                                )}
                              </td>

                              {/* Current Custody / Allocation */}
                              <td className="py-4 px-4 min-w-[240px] align-top">
                                {isInStock ? (
                                  <div className="text-xs">
                                    <span className="text-emerald-900 font-semibold flex items-center gap-1.5">
                                      <Boxes size={13} className="shrink-0 text-emerald-700" />
                                      <span>In IT Storage Depot</span>
                                    </span>
                                    <span className="text-[10px] text-slate-500 block mt-0.5">{item.location}</span>
                                  </div>
                                ) : (
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-900 text-xs flex items-center gap-1">
                                      <User size={12} className="text-slate-500 shrink-0" />
                                      <span>{item.assignedTo?.name}</span>
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate max-w-[190px]">
                                      {item.assignedTo?.email}
                                    </div>
                                  </div>
                                )}
                              </td>
                            </>
                          )}

                          {/* 6. Actions */}
                          <td className="py-4 px-4 text-right min-w-[160px] whitespace-nowrap align-top">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              {isInStock && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssigningItem(item);
                                    setSelectedAssigneeEmpId(effectiveEmployees[0]?.id ? String(effectiveEmployees[0].id) : '');
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1"
                                  title="Assign to person"
                                >
                                  <UserCheck size={13} />
                                  <span>+ Assign</span>
                                </button>
                              )}

                              {isAssigned && (
                                <button
                                  type="button"
                                  onClick={() => handleReturnAsset(item)}
                                  className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                                  title="Return item to IT stock"
                                >
                                  <RotateCcw size={13} />
                                  <span>Return to Stock</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleDeleteAsset(item)}
                                className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-400 hover:border-rose-200 border border-transparent transition-colors cursor-pointer"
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
                <option value="Laptop">Laptop (MacBook, ThinkPad, Dell, HP)</option>
                <option value="Monitor">Screens / Monitor (Dell 4K, LG UltraFine, Samsung)</option>
                <option value="Mouse">Mouse (Logitech MX Master, Apple Magic, Dell)</option>
                <option value="Keyboard">Keyboard (Keychron Mechanical, MX Keys, Apple)</option>
                <option value="Headphones">Headphones &amp; Audio (Sony XM5, Bose, Jabra)</option>
                <option value="RAM">RAM &amp; Memory (Kingston FURY, Crucial, Corsair)</option>
                <option value="Accessory">Accessory &amp; Dock (Thunderbolt Dock, Media Hub)</option>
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
