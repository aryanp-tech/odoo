// src/pages/employee/AssetsPage.jsx
// Dedicated My Office Equipment page synced with IT Custody Inventory + Odoo equipment.details

import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { getStoredSession } from '../../services/authService';
import { callOdooKw } from '../../services/api/apiSlice';
import { getInventoryItemsForEmployee } from '../../services/employeeService';
import {
  Laptop,
  Monitor,
  Mouse,
  Keyboard,
  Headphones,
  Cpu,
  Package,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';

function getIconForCategory(cat) {
  const c = (cat || '').toLowerCase();
  if (c.includes('laptop') || c.includes('macbook')) {
    return { icon: Laptop, iconBg: 'bg-orange-50 text-orange-600 border-orange-100' };
  }
  if (c.includes('monitor') || c.includes('screen') || c.includes('display')) {
    return { icon: Monitor, iconBg: 'bg-orange-50 text-orange-600 border-orange-100' };
  }
  if (c.includes('mouse')) {
    return { icon: Mouse, iconBg: 'bg-orange-50 text-orange-600 border-orange-100' };
  }
  if (c.includes('keyboard')) {
    return { icon: Keyboard, iconBg: 'bg-orange-50 text-orange-600 border-orange-100' };
  }
  if (c.includes('headphone') || c.includes('audio')) {
    return { icon: Headphones, iconBg: 'bg-orange-50 text-orange-600 border-orange-100' };
  }
  if (c.includes('ram') || c.includes('memory')) {
    return { icon: Cpu, iconBg: 'bg-orange-50 text-orange-600 border-orange-100' };
  }
  if (c.includes('security') || c.includes('token')) {
    return { icon: KeyRound, iconBg: 'bg-orange-50 text-orange-600 border-orange-100' };
  }
  return { icon: Package, iconBg: 'bg-orange-50 text-orange-600 border-orange-100' };
}

export default function AssetsPage() {
  const user = getStoredSession();
  const [equipmentList, setEquipmentList] = useState([]);

  const loadAllAssignedEquipment = useCallback(async () => {
    // 1. Live IT Inventory Custody Records for this employee
    const itAssigned = getInventoryItemsForEmployee(user).map((it) => {
      const meta = getIconForCategory(it.category);
      return {
        id: `inv-${it.id}`,
        title: it.name,
        category: it.category === 'Monitor' ? 'Screen / Monitor' : it.category,
        code: it.id,
        serialNumber: it.serialNumber || it.id,
        assignedDate: it.assignedDate || 'Active Custody',
        specifications: it.specifications || '',
        condition: it.condition || 'Good',
        status: 'Assigned by IT',
        icon: meta.icon,
        iconBg: meta.iconBg,
      };
    });

    // 2. Fetch live Odoo equipment.details if available
    let odooEquipment = [];
    try {
      const empId = user?.employee_id || user?.id;
      if (empId) {
        const records = await callOdooKw('equipment.details', 'search_read', [[['use_by', '=', empId]]], {
          fields: ['id', 'name', 'tag_no', 'serial_no', 'state', 'details', 'processor', 'ram'],
        });
        if (Array.isArray(records)) {
          odooEquipment = records.map((eq) => {
            const isLap = (eq.name || '').toLowerCase().includes('nb') || (eq.name || '').toLowerCase().includes('mac');
            const isMon = (eq.name || '').toLowerCase().includes('mn') || (eq.name || '').toLowerCase().includes('monitor');
            const category = isLap ? 'Primary Laptop' : isMon ? 'External Display' : 'Office Equipment';
            const meta = getIconForCategory(category);
            return {
              id: `eq-${eq.id}`,
              title: eq.details || eq.name,
              category,
              code: eq.tag_no ? `IMPX-TAG-${eq.tag_no}` : eq.name,
              serialNumber: eq.serial_no || eq.name || 'LAT-SER-8841',
              assignedDate: 'Active Custody',
              specifications: [eq.processor, eq.ram].filter(Boolean).join(' • '),
              condition: 'Verified',
              status: eq.state === 'not_available' ? 'Assigned' : 'Active',
              icon: meta.icon,
              iconBg: meta.iconBg,
            };
          });
        }
      }
    } catch (err) {
      console.warn('Odoo equipment.details fallback to IT custody inventory:', err);
    }

    // Deduplicate by serialNumber
    const seenSerials = new Set();
    const combined = [];
    [...itAssigned, ...odooEquipment].forEach((item) => {
      const serialKey = (item.serialNumber || item.code || item.id).toLowerCase();
      if (!seenSerials.has(serialKey)) {
        seenSerials.add(serialKey);
        combined.push(item);
      }
    });

    setEquipmentList(combined);
  }, [user?.id, user?.employee_id, user?.email, user?.name]);

  useEffect(() => {
    loadAllAssignedEquipment();
    window.addEventListener('latitude_inventory_updated', loadAllAssignedEquipment);
    return () => window.removeEventListener('latitude_inventory_updated', loadAllAssignedEquipment);
  }, [loadAllAssignedEquipment]);

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800">
      {/* 1. Left Sidebar */}
      <Sidebar activeTab="assets" />

      {/* 2. Main Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopNavbar user={user} />

        <main className="flex-1 p-5 md:p-6 overflow-y-auto">
          <div className="max-w-[1360px] mx-auto space-y-5">
            {/* Hero Wrapper (#FDF1E6 Main Component) */}
            <div className="bg-[#FDF1E6] rounded-3xl border border-[#F5D5B8] p-5 sm:p-6 space-y-5 shadow-xs">
              {/* Page Header */}
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                My Office Equipment
              </h1>

            {/* Top 3 Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
                <div className="text-[11px] font-bold text-orange-700 uppercase tracking-wider mb-1">
                  Assigned Devices
                </div>
                <div className="text-3xl font-black text-slate-900 tracking-tight">
                  {equipmentList.length} {equipmentList.length === 1 ? 'Product' : 'Products'}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
                <div className="text-[11px] font-bold text-orange-700 uppercase tracking-wider mb-1">
                  Equipment Health
                </div>
                <div className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <span>{equipmentList.length > 0 ? '100%' : '0%'}</span>
                  <CheckCircle2 size={22} className={equipmentList.length > 0 ? 'text-orange-500' : 'text-slate-300'} />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
                <div className="text-[11px] font-bold text-orange-700 uppercase tracking-wider mb-1">
                  Support Coverage
                </div>
                <div className="text-3xl font-black text-slate-900 tracking-tight">
                  {equipmentList.length > 0 ? 'IT Managed' : 'None'}
                </div>
              </div>
            </div>
            </div>

            {/* Spacious 3-Column Equipment Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {equipmentList.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center col-span-full shadow-2xs">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 mx-auto flex items-center justify-center mb-3 border border-slate-200">
                    <Laptop size={24} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">No Office Equipment Assigned</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    You do not have any company laptops, monitors, or peripherals assigned right now.
                  </p>
                </div>
              ) : (
                equipmentList.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md hover:border-orange-200 transition-all flex flex-col justify-between"
                    >
                      <div>
                        {/* Top Row: Icon & Status Pill */}
                        <div className="flex items-center justify-between mb-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${item.iconBg}`}>
                            <Icon size={24} />
                          </div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-orange-50 text-orange-800 border border-orange-200 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                            <span>{item.status}</span>
                          </span>
                        </div>

                        {/* Product Name & Category */}
                        <h3 className="text-base font-bold text-slate-900 tracking-tight leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 font-medium">
                          {item.category}
                        </p>
                        {item.specifications && (
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                            {item.specifications}
                          </p>
                        )}

                        {/* Product Metadata */}
                        <div className="mt-5 pt-4 border-t border-slate-100 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Product Code:</span>
                            <span className="font-mono font-bold text-slate-900 bg-slate-50 border border-slate-200 px-2.5 py-0.5 rounded-md shadow-2xs">
                              {item.code}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Serial Number:</span>
                            <span className="font-mono font-medium text-slate-700">
                              {item.serialNumber}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Assigned Date:</span>
                            <span className="font-bold text-slate-900">
                              {item.assignedDate}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
