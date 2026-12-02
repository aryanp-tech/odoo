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
  Eye,
  MapPin,
  ShieldCheck,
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

function parseDeviceSpecs(item) {
  const rawSpecs = item?.specifications || item?.specs || '';
  const combined = `${rawSpecs}, ${item?.name || ''}`;
  const specTokens = String(rawSpecs)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const processorToken =
    item?.specsMap?.processor?.value ||
    specTokens.find((t) => /(intel|core\s*i\d|amd|ryzen|apple\s*m\d|m[1-4]\s*(pro|max|ultra)?|xeon|snapdragon)/i.test(t)) ||
    combined.match(/(Apple\s*M\d+(?:\s*(?:Pro|Max|Ultra))?|Intel\s*Core\s*i\d[-\w]*|AMD\s*Ryzen\s*\d+(?:\s*PRO)?\s*[-\w]*|i[3579]-\d+\w*)/i)?.[0] ||
    'Standard Processor';

  const ramToken =
    item?.specsMap?.ram?.value ||
    item?.specsMap?.capacity?.value ||
    specTokens.find((t) => /(ram|unified memory|ddr\d|lpddr\d|memory)/i.test(t)) ||
    combined.match(/(\d+\s*GB\s*(?:Unified Memory|LPDDR\d\w*|DDR\d\w*|RAM))/i)?.[0] ||
    'Not specified';

  const storageToken =
    item?.specsMap?.storage?.value ||
    specTokens.find((t) => /(ssd|nvme|pcie|hdd|storage|\d+\s*tb)/i.test(t)) ||
    combined.match(/(\d+\s*(?:TB|GB)\s*(?:NVMe|PCIe|SSD|HDD))/i)?.[0] ||
    'Not specified';

  const graphicsToken =
    item?.specsMap?.graphics?.value ||
    specTokens.find((t) => /(rtx|gtx|radeon|gpu|graphics|arc|iris|uhd)/i.test(t)) ||
    'Integrated Graphics';

  const extraTokens = specTokens.filter(
    (t) => t !== processorToken && t !== ramToken && t !== storageToken && t !== graphicsToken
  );

  const customSpecEntries = item?.specsMap
    ? Object.entries(item.specsMap).map(([key, entry]) => ({
        key,
        label: entry?.label || key,
        value: entry?.value || '',
      })).filter((e) => e.value)
    : [];

  return {
    serial: item?.serialNumber || item?.serial || 'N/A',
    processor: processorToken,
    ram: ramToken,
    storage: storageToken,
    graphics: graphicsToken,
    customSpecEntries,
    extra: extraTokens.length > 0 ? extraTokens.join(' • ') : 'Standard factory configuration',
    fullSpecs: rawSpecs || 'No additional technical details recorded.',
  };
}

export default function ItHardwareCatalogView({
  inventoryItems = [],
  hardwareAlerts = [],
  statusFilter: controlledStatusFilter,
  onChangeStatusFilter,
  onSelectAlertEmployee,
  onOpenAddModalForCategory,
  onAssignItem,
  onReturnItem,
  onDeleteItem,
}) {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [internalStatusFilter, setInternalStatusFilter] = useState('ALL');
  const [laptopSubFilter, setLaptopSubFilter] = useState('ALL'); // 'ALL' | 'macbook' | 'windows'
  const [searchQuery, setSearchQuery] = useState('');
  const [viewSpecItem, setViewSpecItem] = useState(null);

  const statusFilter = controlledStatusFilter ?? internalStatusFilter;
  const setStatusFilter = (val) => {
    setInternalStatusFilter(val);
    onChangeStatusFilter?.(val);
  };

  // Lock background scroll cleanly when specs modal is open
  useBodyScrollLock(Boolean(viewSpecItem));

  const orderedCategories = useMemo(() => {
    const allCat = HARDWARE_CATEGORIES.find((c) => c.id === 'ALL');
    const rest = HARDWARE_CATEGORIES.filter((c) => c.id !== 'ALL');
    return allCat ? [allCat, ...rest] : rest;
  }, []);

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

  const activeCategoryMeta = useMemo(
    () => HARDWARE_CATEGORIES.find((c) => c.id === selectedCategory) || HARDWARE_CATEGORIES[0],
    [selectedCategory]
  );

  // Products belonging to the selected category (and laptop sub-filter)
  const categoryItemsAll = useMemo(() => {
    return inventoryItems.filter((item) => {
      if (selectedCategory !== 'ALL' && normalizeCategory(item.category) !== selectedCategory) {
        return false;
      }
      if (selectedCategory === 'Laptop' && laptopSubFilter !== 'ALL') {
        const isMac = (item.name || '').toLowerCase().includes('macbook') || item.subCategory === 'MacBook';
        if (laptopSubFilter === 'macbook' && !isMac) return false;
        if (laptopSubFilter === 'windows' && isMac) return false;
      }
      return true;
    });
  }, [inventoryItems, selectedCategory, laptopSubFilter]);

  const statusCounts = useMemo(() => {
    return {
      ALL: categoryItemsAll.length,
      in_stock: categoryItemsAll.filter((i) => i.status === 'in_stock').length,
      assigned: categoryItemsAll.filter((i) => i.status === 'assigned').length,
    };
  }, [categoryItemsAll]);

  const filteredItems = useMemo(() => {
    return categoryItemsAll.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const hay = `${item.name} ${item.serialNumber} ${item.specifications || ''} ${item.assignedTo?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryItemsAll, statusFilter, searchQuery]);

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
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

      {/* TOP FILTER BAR + LIVE PRODUCTS GRID BELOW */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
        {/* Category Filter Pills */}
        <div className="flex flex-col gap-3.5 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {orderedCategories.map((cat) => {
                const Icon = cat.icon;
                const stats = categoryStats[cat.id] || { total: 0 };
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setLaptopSubFilter('ALL');
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#F28C28] text-white border-[#F28C28] shadow-xs'
                        : 'bg-[#F1F5F9] text-slate-700 border-[#D7DEE7] hover:bg-white hover:border-orange-300'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{cat.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                        isActive ? 'bg-white/25 text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      {stats.total}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onOpenAddModalForCategory && onOpenAddModalForCategory(selectedCategory === 'ALL' ? 'Laptop' : selectedCategory)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <Plus size={14} />
              <span>Add {selectedCategory === 'ALL' ? 'Product' : activeCategoryMeta.label.replace(/s$/, '')}</span>
            </button>
          </div>

          {/* Secondary Toolbar: Status Pills + Laptop Subfilter + Search */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL', label: `All (${statusCounts.ALL})` },
                { id: 'in_stock', label: `Available (${statusCounts.in_stock})` },
                { id: 'assigned', label: `Assigned (${statusCounts.assigned})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    statusFilter === pill.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {pill.label}
                </button>
              ))}

              {selectedCategory === 'Laptop' && (
                <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                  {[
                    { id: 'ALL', label: 'All Laptops' },
                    { id: 'macbook', label: 'MacBook' },
                    { id: 'windows', label: 'Windows' },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setLaptopSubFilter(sub.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer border ${
                        laptopSubFilter === sub.id
                          ? 'bg-orange-50 text-orange-700 border-orange-200'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative min-w-[240px] flex-1 sm:flex-initial">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search model, serial, or assignee..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:bg-white focus:border-orange-400"
              />
            </div>
          </div>
        </div>

        {/* Filtered Products Grid */}
        {filteredItems.length === 0 ? (
          <div className="bg-slate-50/60 rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 space-y-2">
            <activeCategoryMeta.icon size={32} className="mx-auto text-slate-300" />
            <p className="text-sm font-bold text-slate-700">
              No {statusFilter === 'in_stock' ? 'available' : statusFilter === 'assigned' ? 'assigned' : ''} {activeCategoryMeta.label.toLowerCase()} found
            </p>
            <p className="text-xs text-slate-500">
              Try switching category/status filters above or add a new unit.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const isAvailable = item.status === 'in_stock';
              const itemCat = normalizeCategory(item.category);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-orange-300 hover:shadow-sm transition-all flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">{item.name}</h4>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                          isAvailable
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-orange-50 text-orange-700 border-orange-200'
                        }`}
                      >
                        {isAvailable ? 'Available' : 'Assigned'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono font-bold text-slate-700">
                        <Tag size={10} /> {item.serialNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-semibold text-slate-700">
                        {item.condition || 'Good'}
                      </span>
                      {selectedCategory === 'ALL' && (
                        <span className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 font-semibold text-orange-700">
                          {itemCat}
                        </span>
                      )}
                    </div>

                    {item.specifications && (
                      <p className="text-xs text-slate-500 line-clamp-1" title={item.specifications}>
                        {item.specifications}
                      </p>
                    )}

                    {isAvailable ? (
                      <div className="text-xs text-orange-700 font-medium">
                        Depot: {item.location || 'IT Storage Depot'}
                      </div>
                    ) : (
                      <div className="text-xs text-orange-700 font-semibold">
                        Assigned to: {item.assignedTo?.name || 'Employee'}
                        {item.assignedDate ? ` (${item.assignedDate})` : ''}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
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
                      onClick={() => setViewSpecItem(item)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 border border-slate-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <Eye size={13} />
                      <span>View</span>
                    </button>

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

      {/* DEVICE FULL SPECIFICATIONS VIEW POPUP */}
      {viewSpecItem && (() => {
        const parsed = parseDeviceSpecs(viewSpecItem);
        const isSpecAvailable = viewSpecItem.status === 'in_stock';
        return (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col">
              {/* Header */}
              <div className="px-6 py-5 border-b border-slate-200 bg-[#F8FAFC] flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#F28C28] border border-orange-200 flex items-center justify-center shrink-0">
                    <Laptop size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                        {normalizeCategory(viewSpecItem.category)}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          isSpecAvailable
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {isSpecAvailable ? 'Available in Stock' : 'Assigned'}
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-slate-900 mt-1.5 leading-snug">
                      {viewSpecItem.name}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setViewSpecItem(null)}
                  className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Specification Cards Grid */}
              <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Tag size={12} className="text-orange-600" />
                      <span>Serial Code</span>
                    </div>
                    <div className="text-sm font-mono font-black text-slate-900 mt-1">
                      {parsed.serial}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Cpu size={12} className="text-orange-600" />
                      <span>Processor (CPU)</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      {parsed.processor}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Boxes size={12} className="text-orange-600" />
                      <span>RAM / Memory</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      {parsed.ram}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Package size={12} className="text-orange-600" />
                      <span>Storage</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      {parsed.storage}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <MapPin size={12} className="text-orange-600" />
                      <span>Depot / Location</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      {viewSpecItem.location || 'IT Storage'}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck size={12} className="text-orange-600" />
                      <span>Condition</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      {viewSpecItem.condition || 'Good'}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 sm:col-span-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Cpu size={12} className="text-orange-600" />
                      <span>Graphics Card (GPU)</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      {parsed.graphics}
                    </div>
                  </div>
                </div>

                {parsed.customSpecEntries.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {parsed.customSpecEntries.map((spec) => (
                      <div key={spec.key} className="p-3.5 rounded-2xl bg-orange-50/40 border border-orange-200/70">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                          {spec.label}
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5">
                          {spec.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Full Hardware Specifications & Graphics / Color */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Full Hardware Specifications
                  </div>
                  <p className="text-xs font-medium text-slate-700 leading-relaxed">
                    {parsed.fullSpecs}
                  </p>
                  {parsed.extra && (
                    <p className="text-xs text-slate-500 pt-1">
                      <span className="font-semibold text-slate-600">Additional Details:</span> {parsed.extra}
                    </p>
                  )}
                </div>

                {!isSpecAvailable && viewSpecItem.assignedTo && (
                  <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                        Currently Assigned To
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {viewSpecItem.assignedTo.name || 'Employee'}
                        {viewSpecItem.assignedDate ? ` • Since ${viewSpecItem.assignedDate}` : ''}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="px-6 py-4 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setViewSpecItem(null)}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  Close
                </button>
                {isSpecAvailable ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewSpecItem;
                      setViewSpecItem(null);
                      onAssignItem && onAssignItem(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <UserCheck size={14} />
                    <span>Give to Employee</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewSpecItem;
                      setViewSpecItem(null);
                      onReturnItem && onReturnItem(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    <span>Return to Stock</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
