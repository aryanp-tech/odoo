// src/components/it/ItEmployeeEquipmentView.jsx
// IT Workspace View: Browse Employees List -> Inspect Employee's Company Equipment -> Assign Available Stock Directly

import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Search,
  X,
  ArrowLeft,
  Laptop,
  Monitor,
  Mouse,
  Keyboard,
  Headphones,
  Cpu,
  Package,
  Plus,
  RotateCcw,
  ChevronRight,
  Mail,
  Building2,
  CheckCircle2,
  Tag,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  assignInventoryItem,
  returnInventoryItem,
  getInventoryItemsForEmployee,
} from '../../services/employeeService';

function getCatIcon(category) {
  switch (category) {
    case 'Laptop':
      return <Laptop size={16} className="text-orange-600" />;
    case 'Monitor':
    case 'External Monitor':
    case 'Screen':
      return <Monitor size={16} className="text-slate-700" />;
    case 'Mouse':
      return <Mouse size={16} className="text-orange-700" />;
    case 'Keyboard':
      return <Keyboard size={16} className="text-orange-600" />;
    case 'Headphones':
      return <Headphones size={16} className="text-slate-700" />;
    case 'RAM':
    case 'RAM Module':
      return <Cpu size={16} className="text-orange-700" />;
    default:
      return <Package size={16} className="text-orange-700" />;
  }
}

export default function ItEmployeeEquipmentView({
  employees = [],
  inventoryItems = [],
  onInventoryUpdated,
  initialTarget = null,
  onClearInitialTarget,
}) {
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [empSearch, setEmpSearch] = useState('');
  const [custodyFilter, setCustodyFilter] = useState('all'); // 'all' | 'with_equipment' | 'needs_equipment'
  const [showAssignStock, setShowAssignStock] = useState(false);
  const [stockSearch, setStockSearch] = useState('');
  const [stockCategory, setStockCategory] = useState('ALL');

  // Auto-open specific employee & available stock drawer when IT clicks an onboarding notification
  useEffect(() => {
    if (!initialTarget || (!initialTarget.name && !initialTarget.email && !initialTarget.id)) {
      return;
    }
    const targetEmail = (initialTarget.email || '').toLowerCase().trim();
    const targetName = (initialTarget.name || '').toLowerCase().trim();
    const targetId = initialTarget.id ? String(initialTarget.id) : null;

    const found = employees.find(
      (e) =>
        (targetId && (String(e.employee_id) === targetId || String(e.id) === targetId)) ||
        (targetEmail && (e.work_email || e.email || '').toLowerCase() === targetEmail) ||
        (targetName && (e.name || '').toLowerCase() === targetName)
    );

    setSelectedEmp(
      found || {
        id: initialTarget.id || Date.now(),
        employee_id: initialTarget.id || null,
        name: initialTarget.name || 'New Employee',
        work_email: initialTarget.email || '',
        email: initialTarget.email || '',
        job_title: 'New Joiner',
        department: 'Newly Onboarded',
      }
    );

    if (initialTarget.openAssignPanel) {
      setShowAssignStock(true);
    }
  }, [initialTarget, employees]);

  const enrichedEmployees = useMemo(() => {
    return employees.map((emp) => {
      const heldItems = getInventoryItemsForEmployee(emp, inventoryItems);
      return {
        ...emp,
        heldItems,
        heldCount: heldItems.length,
      };
    });
  }, [employees, inventoryItems]);

  const filteredEmployees = useMemo(() => {
    return enrichedEmployees.filter((emp) => {
      if (custodyFilter === 'with_equipment' && emp.heldCount === 0) return false;
      if (custodyFilter === 'needs_equipment' && emp.heldCount > 0) return false;

      if (empSearch.trim()) {
        const q = empSearch.toLowerCase().trim();
        const deptName = Array.isArray(emp.department_id)
          ? emp.department_id[1]
          : (emp.department || '');
        const email = emp.work_email || emp.email || '';
        const hay = `${emp.name} ${email} ${emp.job_title || ''} ${deptName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedEmployees, custodyFilter, empSearch]);

  // Live assigned equipment for whichever employee is currently selected
  const activeSelectedEmp = useMemo(() => {
    if (!selectedEmp) return null;
    const match = enrichedEmployees.find(
      (e) =>
        (selectedEmp.id && String(e.id) === String(selectedEmp.id)) ||
        ((selectedEmp.work_email || selectedEmp.email) &&
          (e.work_email || e.email || '').toLowerCase() ===
            (selectedEmp.work_email || selectedEmp.email || '').toLowerCase()) ||
        (e.name || '').toLowerCase() === (selectedEmp.name || '').toLowerCase()
    );
    return match || {
      ...selectedEmp,
      heldItems: getInventoryItemsForEmployee(selectedEmp, inventoryItems),
    };
  }, [selectedEmp, enrichedEmployees, inventoryItems]);

  // Available In-Stock products that IT can immediately issue to the selected employee
  const availableStock = useMemo(() => {
    return inventoryItems.filter((item) => {
      if (item.status !== 'in_stock') return false;
      if (stockCategory !== 'ALL') {
        const itemCat = item.category === 'External Monitor' ? 'Monitor' : item.category === 'RAM Module' ? 'RAM' : item.category;
        if (itemCat !== stockCategory && item.category !== stockCategory) return false;
      }
      if (stockSearch.trim()) {
        const q = stockSearch.toLowerCase().trim();
        const hay = `${item.name} ${item.serialNumber} ${item.specifications || ''} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [inventoryItems, stockCategory, stockSearch]);

  const handleAssignToSelected = (item) => {
    if (!activeSelectedEmp) return;
    assignInventoryItem(item.id, {
      id: activeSelectedEmp.employee_id || activeSelectedEmp.id,
      name: activeSelectedEmp.name,
      email:
        activeSelectedEmp.work_email ||
        activeSelectedEmp.email ||
        `${activeSelectedEmp.name.toLowerCase().replace(/\s+/g, '.')}@latitudetechnolabs.org`,
    });
    toast.success(`${item.name} assigned to ${activeSelectedEmp.name}!`);
    if (onInventoryUpdated) onInventoryUpdated();
  };

  const handleReturnFromSelected = (item) => {
    returnInventoryItem(item.id);
    toast.success(`${item.name} returned to IT stock.`);
    if (onInventoryUpdated) onInventoryUpdated();
  };

  // VIEW A: SELECTED EMPLOYEE'S COMPANY EQUIPMENT + AVAILABLE PRODUCT PICKER
  if (activeSelectedEmp) {
    const heldItems = activeSelectedEmp.heldItems || [];
    const deptName = Array.isArray(activeSelectedEmp.department_id)
      ? activeSelectedEmp.department_id[1]
      : (activeSelectedEmp.department || 'Latitude Techno Labs');
    const empEmail = activeSelectedEmp.work_email || activeSelectedEmp.email || '';

    return (
      <div className="space-y-5 animate-in fade-in duration-150">
        {/* Top Control Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setSelectedEmp(null);
                setShowAssignStock(false);
                if (onClearInitialTarget) onClearInitialTarget();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>All Employees</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 font-black text-xs flex items-center justify-center shrink-0">
                {(activeSelectedEmp.name || 'EM').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-black text-slate-900">{activeSelectedEmp.name}</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                    {heldItems.length} {heldItems.length === 1 ? 'Product' : 'Products'} Held
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-medium mt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Building2 size={11} /> {deptName}
                  </span>
                  {empEmail && (
                    <span className="inline-flex items-center gap-1">
                      <Mail size={11} /> {empEmail}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAssignStock((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus size={14} />
            <span>{showAssignStock ? 'Hide Available Stock' : 'Give Available Product'}</span>
          </button>
        </div>

        {/* Assign Available Product Panel (Open on demand or directly from HR Notification click!) */}
        {showAssignStock && (
          <div className="bg-orange-50/40 rounded-3xl border border-orange-200/80 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Issue Available IT Product to {activeSelectedEmp.name}
                </h3>
                <p className="text-[11px] text-slate-600 font-medium">
                  Select any available in-stock company product below to assign custody immediately
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={stockCategory}
                  onChange={(e) => setStockCategory(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  <option value="ALL">All Categories</option>
                  <option value="Laptop">Laptops</option>
                  <option value="Monitor">Screens / Monitors</option>
                  <option value="Mouse">Mouse</option>
                  <option value="Keyboard">Keyboards</option>
                  <option value="Headphones">Headphones</option>
                  <option value="RAM">RAM Modules</option>
                  <option value="Accessory">Accessories &amp; Docks</option>
                </select>

                <div className="relative min-w-[200px]">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={stockSearch}
                    onChange={(e) => setStockSearch(e.target.value)}
                    placeholder="Search available stock..."
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>

            {availableStock.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                No available in-stock products match your filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {availableStock.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                          {getCatIcon(item.category)}
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                          In Stock
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 leading-snug">{item.name}</h4>
                      <div className="text-[11px] font-mono text-slate-500 mt-1 flex items-center gap-1">
                        <Tag size={10} /> {item.serialNumber}
                      </div>
                      {item.specifications && (
                        <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{item.specifications}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAssignToSelected(item)}
                      className="w-full py-2 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 size={13} />
                      <span>Give Product to {activeSelectedEmp.name.split(' ')[0]}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Held Equipment List for Selected Employee */}
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Company Office Equipment Assigned to {activeSelectedEmp.name}
              </h3>
              <p className="text-[11px] text-slate-500">
                Real-time IT custody ledger synced directly with the employee&apos;s &ldquo;My Equipment&rdquo; portal
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
              {heldItems.length} Active Items
            </span>
          </div>

          {heldItems.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <Laptop size={32} className="mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No Company Products Assigned Yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Click &ldquo;Give Available Product&rdquo; above to assign a laptop, screen, mouse, keyboard, or headset to {activeSelectedEmp.name}.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
              {heldItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white transition-all flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                        {getCatIcon(item.category)}
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                        {item.category}
                      </span>
                    </div>
                    <h4 className="text-xs font-black text-slate-900 leading-snug">{item.name}</h4>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                      {item.specifications || 'Standard configuration'}
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Serial Number:</span>
                        <span className="font-mono font-bold text-slate-800">{item.serialNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Assigned Date:</span>
                        <span className="font-bold text-slate-800">{item.assignedDate || 'Active'}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleReturnFromSelected(item)}
                    className="w-full py-1.5 px-3 rounded-xl bg-white hover:bg-orange-50 text-orange-800 border border-orange-200 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw size={12} />
                    <span>Collect / Return to IT Stock</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // VIEW B: EMPLOYEES LIST (Click any employee to view/assign their office equipment)
  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* Filter & Search Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All Employees (${enrichedEmployees.length})` },
            {
              id: 'with_equipment',
              label: `Has Products (${enrichedEmployees.filter((e) => e.heldCount > 0).length})`,
            },
            {
              id: 'needs_equipment',
              label: `No Products Assigned (${enrichedEmployees.filter((e) => e.heldCount === 0).length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCustodyFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                custodyFilter === tab.id
                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={empSearch}
            onChange={(e) => setEmpSearch(e.target.value)}
            placeholder="Search employee name, dept, email..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder:text-slate-400 focus:bg-white focus:border-orange-400"
          />
          {empSearch && (
            <button
              type="button"
              onClick={() => setEmpSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Employees Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEmployees.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
            <Users size={30} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">No employees match your filters</p>
          </div>
        ) : (
          filteredEmployees.map((emp) => {
            const deptName = Array.isArray(emp.department_id)
              ? emp.department_id[1]
              : (emp.department || 'Latitude Techno Labs');
            const email = emp.work_email || emp.email || '';

            return (
              <button
                key={`${emp.id}-${email || emp.name}`}
                type="button"
                onClick={() => setSelectedEmp(emp)}
                className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-orange-300 hover:shadow-md transition-all text-left flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3 w-full">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 font-black text-xs flex items-center justify-center shrink-0">
                      {(emp.name || 'EM').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 truncate group-hover:text-orange-700">
                        {emp.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate">{emp.job_title || deptName}</p>
                      {email && <p className="text-[10px] text-slate-400 truncate mt-0.5">{email}</p>}
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400 group-hover:text-orange-600 shrink-0 mt-1" />
                </div>

                {/* Summary of Assigned Equipment */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 w-full">
                  {emp.heldCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
                      <Laptop size={12} />
                      <span>
                        {emp.heldCount} {emp.heldCount === 1 ? 'Product' : 'Products'} Assigned
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
                      No Product Assigned
                    </span>
                  )}

                  <span className="text-[11px] font-bold text-orange-600 group-hover:translate-x-0.5 transition-transform">
                    View / Give &rarr;
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
