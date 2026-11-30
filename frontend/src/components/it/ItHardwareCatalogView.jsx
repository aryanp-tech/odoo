// src/components/it/ItHardwareCatalogView.jsx
// Category-First Hardware Inventory View + In-Page Category Drill-Down Modal (Defaults to Available In Stock)

import React, { useState, useMemo } from 'react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import {
  Laptop,
  Monitor,
  Mouse,
  Keyboard,
  Headphones,
  Cpu,
  Package,
  Boxes,
  Plus,
  Search,
  X,
  Tag,
  UserCheck,
  RotateCcw,
  Trash2,
  ChevronRight,
} from 'lucide-react';

export const HARDWARE_CATEGORIES = [
  {
    id: 'Laptop',
    label: 'Laptops',
    sublabel: 'MacBooks & Windows',
    icon: Laptop,
    cardBg: 'bg-white border-slate-200/90 hover:border-orange-300',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
    pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    id: 'Monitor',
    label: 'Screens & Monitors',
    sublabel: '4K Displays & Docks',
    icon: Monitor,
    cardBg: 'bg-white border-slate-200/90 hover:border-orange-300',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
    pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    id: 'Mouse',
    label: 'Mouse',
    sublabel: 'Wireless & Ergonomic',
    icon: Mouse,
    cardBg: 'bg-white border-slate-200/90 hover:border-orange-300',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
    pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    id: 'Keyboard',
    label: 'Keyboards',
    sublabel: 'Mechanical & Magic',
    icon: Keyboard,
    cardBg: 'bg-white border-slate-200/90 hover:border-orange-300',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
    pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    id: 'Headphones',
    label: 'Headphones',
    sublabel: 'ANC & Call Headsets',
    icon: Headphones,
    cardBg: 'bg-white border-slate-200/90 hover:border-orange-300',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
    pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    id: 'RAM',
    label: 'RAM Modules',
    sublabel: 'DDR4 & DDR5 Memory',
    icon: Cpu,
    cardBg: 'bg-white border-slate-200/90 hover:border-orange-300',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
    pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    id: 'Accessory',
    label: 'Accessories & Docks',
    sublabel: 'Hubs, Adapters & Cables',
    icon: Package,
    cardBg: 'bg-white border-slate-200/90 hover:border-orange-300',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
    pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    id: 'ALL',
    label: 'All Products',
    sublabel: 'Complete Inventory List',
    icon: Boxes,
    cardBg: 'bg-white border-slate-200/90 hover:border-orange-300',
    iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
    pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
];

function normalizeCategory(raw) {
  if (raw === 'External Monitor' || raw === 'Screen') return 'Monitor';
  if (raw === 'RAM Module') return 'RAM';
  return raw || 'Accessory';
}

export default function ItHardwareCatalogView({
  inventoryItems = [],
  hardwareAlerts = [],
  onSelectAlertEmployee,
  onOpenAddModalForCategory,
  onAssignItem,
  onReturnItem,
  onDeleteItem,
}) {
  const [openCategory, setOpenCategory] = useState(null); // null | 'Laptop' | 'Monitor' | ...
  const [popupStatus, setPopupStatus] = useState('in_stock'); // Default: Available in Stock!
  const [popupLaptopFilter, setPopupLaptopFilter] = useState('ALL'); // 'ALL' | 'macbook' | 'windows'
  const [popupSearch, setPopupSearch] = useState('');

  // Lock background scroll cleanly when category popup is open
  useBodyScrollLock(Boolean(openCategory));

  const categoryStats = useMemo(() => {
    const map = {};
    HARDWARE_CATEGORIES.forEach((c) => {
      map[c.id] = { total: 0, inStock: 0, assigned: 0 };
    });

    inventoryItems.forEach((item) => {
      const cat = normalizeCategory(item.category);
      if (!map[cat]) map[cat] = { total: 0, inStock: 0, assigned: 0 };
      map[cat].total++;
      map.ALL.total++;
      if (item.status === 'in_stock') {
        map[cat].inStock++;
        map.ALL.inStock++;
      } else if (item.status === 'assigned') {
        map[cat].assigned++;
        map.ALL.assigned++;
      }
    });
    return map;
  }, [inventoryItems]);

  const handleOpenCategory = (catId) => {
    setOpenCategory(catId);
    setPopupStatus('in_stock'); // Always open straight to Available products first!
    setPopupLaptopFilter('ALL');
    setPopupSearch('');
  };

  const activeCategoryMeta = useMemo(
    () => HARDWARE_CATEGORIES.find((c) => c.id === openCategory) || HARDWARE_CATEGORIES[0],
    [openCategory]
  );

  // Products belonging to the opened category (across all statuses)
  const categoryItemsAll = useMemo(() => {
    if (!openCategory) return [];
    return inventoryItems.filter((item) => {
      if (openCategory !== 'ALL' && normalizeCategory(item.category) !== openCategory) {
        return false;
      }
      if (openCategory === 'Laptop' && popupLaptopFilter !== 'ALL') {
        const isMac = (item.name || '').toLowerCase().includes('macbook') || item.subCategory === 'MacBook';
        if (popupLaptopFilter === 'macbook' && !isMac) return false;
        if (popupLaptopFilter === 'windows' && isMac) return false;
      }
      return true;
    });
  }, [inventoryItems, openCategory, popupLaptopFilter]);

  const popupCounts = useMemo(() => {
    return {
      in_stock: categoryItemsAll.filter((i) => i.status === 'in_stock').length,
      assigned: categoryItemsAll.filter((i) => i.status === 'assigned').length,
      ALL: categoryItemsAll.length,
    };
  }, [categoryItemsAll]);

  const filteredPopupItems = useMemo(() => {
    return categoryItemsAll.filter((item) => {
      if (popupStatus !== 'ALL' && item.status !== popupStatus) return false;
      if (popupSearch.trim()) {
        const q = popupSearch.toLowerCase().trim();
        const hay = `${item.name} ${item.serialNumber} ${item.specifications || ''} ${item.assignedTo?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryItemsAll, popupStatus, popupSearch]);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Compact Onboarding Hardware Alerts Strip (if HR onboarded new employees) */}
      {hardwareAlerts.length > 0 && (
        <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-200/80 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900">
              <Laptop size={15} className="text-orange-600" />
              <span>Pending Onboarding Hardware Requests ({hardwareAlerts.length})</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {hardwareAlerts.slice(0, 4).map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => onSelectAlertEmployee && onSelectAlertEmployee(alert)}
                className="p-3 rounded-xl bg-white hover:bg-orange-50/60 border border-orange-200/80 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{alert.title}</div>
                  <div className="text-[11px] text-slate-500 truncate">{alert.message}</div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold shrink-0">
                  Assign &rarr;
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clean Category-First Showcase */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Boxes size={18} className="text-orange-600" />
            <span>Hardware Categories</span>
          </h2>

          <button
            type="button"
            onClick={() => onOpenAddModalForCategory && onOpenAddModalForCategory('Laptop')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus size={14} />
            <span>Add New Product</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HARDWARE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const stats = categoryStats[cat.id] || { total: 0, inStock: 0, assigned: 0 };
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleOpenCategory(cat.id)}
                className={`group p-5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md ${cat.cardBg}`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs ${cat.iconBg}`}>
                    <Icon size={20} />
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-black border ${cat.pillBg}`}>
                    {stats.inStock} Available
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-black text-slate-900 group-hover:text-orange-700 transition-colors">
                    {cat.label}
                  </h3>
                  <p className="text-[11px] text-slate-600 font-medium mt-0.5">{cat.sublabel}</p>
                </div>

                <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between text-[11px] w-full">
                  <span className="font-semibold text-slate-600">
                    {stats.total} Total ({stats.assigned} Assigned)
                  </span>
                  <span className="font-bold text-orange-600 inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                    Open <ChevronRight size={13} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* IN-PAGE CATEGORY POPUP MODAL (Not a separate window — shows available items first!) */}
      {openCategory && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overscroll-contain animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden text-slate-900">
            {/* Popup Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-[#FFF7ED] via-white to-white border-b border-orange-100 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-2xs shrink-0 ${activeCategoryMeta.iconBg}`}>
                  <activeCategoryMeta.icon size={21} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                    {activeCategoryMeta.label}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">
                    {popupCounts.in_stock} Available in Stock &bull; {popupCounts.assigned} Assigned &bull; {popupCounts.ALL} Total
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const targetCat = openCategory === 'ALL' ? 'Laptop' : openCategory;
                    onOpenAddModalForCategory && onOpenAddModalForCategory(targetCat);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Add {openCategory === 'ALL' ? 'Product' : activeCategoryMeta.label.replace(/s$/, '')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpenCategory(null)}
                  className="p-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 border border-slate-200 cursor-pointer"
                  title="Close category popup"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Popup Toolbar: Available Stock (default) | Assigned | All + Laptop Subfilter + Search */}
            <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'in_stock', label: `Available (${popupCounts.in_stock})`, activeCls: 'bg-orange-600 text-white border-orange-600' },
                  { id: 'assigned', label: `Assigned (${popupCounts.assigned})`, activeCls: 'bg-slate-800 text-white border-slate-800' },
                  { id: 'ALL', label: `All (${popupCounts.ALL})`, activeCls: 'bg-orange-600 text-white border-orange-600' },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setPopupStatus(pill.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      popupStatus === pill.id
                        ? pill.activeCls
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}

                {openCategory === 'Laptop' && (
                  <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
                    {[
                      { id: 'ALL', label: 'All Laptops' },
                      { id: 'macbook', label: 'MacBook' },
                      { id: 'windows', label: 'Windows' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setPopupLaptopFilter(sub.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          popupLaptopFilter === sub.id
                            ? 'bg-orange-50 text-orange-700 border border-orange-200'
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative min-w-[210px] flex-1 sm:flex-initial">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={popupSearch}
                  onChange={(e) => setPopupSearch(e.target.value)}
                  placeholder="Search model or serial..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:border-orange-400"
                />
              </div>
            </div>

            {/* Popup Items Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 bg-slate-50/40">
              {filteredPopupItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
                  <activeCategoryMeta.icon size={32} className="mx-auto text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">
                    No {popupStatus === 'in_stock' ? 'available' : popupStatus === 'assigned' ? 'assigned' : ''} {activeCategoryMeta.label.toLowerCase()} found
                  </p>
                  <p className="text-xs text-slate-500">
                    Try switching filter tabs above or add a new unit into this category.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredPopupItems.map((item) => {
                    const isAvailable = item.status === 'in_stock';
                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:border-orange-200 transition-all flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900 leading-snug">{item.name}</h4>
                            {isAvailable ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 shrink-0">
                                Available
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 shrink-0">
                                Assigned
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono font-bold text-slate-700">
                              <Tag size={10} /> {item.serialNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-semibold text-slate-700">
                              {item.condition || 'Good'}
                            </span>
                          </div>

                          {item.specifications && (
                            <p className="text-[11px] text-slate-500 line-clamp-1" title={item.specifications}>
                              {item.specifications}
                            </p>
                          )}

                          {isAvailable ? (
                            <div className="text-[11px] text-orange-700 font-medium">
                              Depot: {item.location || 'IT Storage Depot'}
                            </div>
                          ) : (
                            <div className="text-[11px] text-orange-700 font-semibold">
                              Assigned to: {item.assignedTo?.name || 'Employee'}
                              {item.assignedDate ? ` (${item.assignedDate})` : ''}
                            </div>
                          )}
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          {isAvailable ? (
                            <button
                              type="button"
                              onClick={() => onAssignItem && onAssignItem(item)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-colors cursor-pointer"
                            >
                              <UserCheck size={13} />
                              <span>Give to Employee</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onReturnItem && onReturnItem(item)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <RotateCcw size={13} />
                              <span>Return to Stock</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onDeleteItem && onDeleteItem(item)}
                            title="Delete product"
                            className="p-2 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
