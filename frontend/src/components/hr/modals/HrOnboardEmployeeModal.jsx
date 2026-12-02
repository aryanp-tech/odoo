// src/components/hr/modals/HrOnboardEmployeeModal.jsx
// Modal for HR Admin to create an employee with basic info and dispatch Onboarding Process Email

import React, { useState } from 'react';
import {
  X,
  UserPlus,
  Sparkles,
  Send,
  Eye,
  EyeOff,
  Laptop,
  Mouse,
  Keyboard,
  Monitor,
  Headphones,
  Package,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  createEmployee,
  createOnboardingRecord,
  getInventoryItems,
  getAvailableDepartments,
  saveCustomDepartment,
  getManagerAndTeamLeadOptions,
} from '../../../services/employeeService';
import { createNotification } from '../../../services/notificationService';

const ONBOARDING_ROLES = [
  { id: 'employee', label: 'Standard Employee' },
  { id: 'it_officer', label: 'IT Support Officer (Helpdesk / IT Desk)' },
  { id: 'it_admin', label: 'IT Administrator' },
  { id: 'devops', label: 'DevOps & Cloud Engineer' },
  { id: 'team_lead', label: 'Team Leader (TL)' },
  { id: 'project_manager', label: 'Project Manager' },
  { id: 'hr_officer', label: 'HR Officer' },
  { id: 'hr_admin', label: 'HR Administrator' },
];

const HARDWARE_CATEGORIES = [
  { id: 'Laptop', label: 'Laptops', icon: Laptop },
  { id: 'Mouse', label: 'Mouse', icon: Mouse },
  { id: 'Keyboard', label: 'Keyboards', icon: Keyboard },
  { id: 'Monitor', label: 'Screens / Monitors', icon: Monitor },
  { id: 'Headphones', label: 'Headphones', icon: Headphones },
  { id: 'Accessory', label: 'Pads & Accessories', icon: Package },
];

export default function HrOnboardEmployeeModal({
  isOpen,
  onClose,
  onEmployeeOnboarded,
  departments = [],
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const availableDepts = getAvailableDepartments(
    departments.map((d) => (typeof d === 'string' ? d : d?.name)).filter(Boolean)
  );
  const [department, setDepartment] = useState(availableDepts[0] || 'PHP');
  const [customDepartment, setCustomDepartment] = useState('');
  const [role, setRole] = useState('employee');
  const managerOptions = getManagerAndTeamLeadOptions();
  const [managerId, setManagerId] = useState('');
  const [managerName, setManagerName] = useState('');
  const [phone, setPhone] = useState('');
  const [joiningDate, setJoiningDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [workingType, setWorkingType] = useState('Hybrid (Full-Time)');
  const [password, setPassword] = useState('Welcome@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [sendEmail, setSendEmail] = useState(true);
  const [notes, setNotes] = useState('');
  const [selectedHardwareIds, setSelectedHardwareIds] = useState([]);
  const [delegateToIt, setDelegateToIt] = useState(true);
  const [hwCategoryFilter, setHwCategoryFilter] = useState('Laptop');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Available IT inventory items in stock
  const availableHardware = getInventoryItems().filter((item) => item.status === 'in_stock');

  const toggleHardware = (hwId) => {
    setSelectedHardwareIds((prev) =>
      prev.includes(hwId) ? prev.filter((id) => id !== hwId) : [...prev, hwId]
    );
  };

  if (!isOpen) return null;

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
    let generated = '';
    for (let i = 0; i < 10; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(generated);
    toast.success('Generated secure temporary password');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Please enter employee full name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter a valid work email');
      return;
    }
    if (!jobTitle.trim()) {
      toast.error('Please enter job title / designation');
      return;
    }
    if (!password || password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    const requiresManager = !['team_lead', 'project_manager'].includes(role);
    if (requiresManager && !managerId) {
      toast.error('Please assign a Reporting Manager / Team Lead');
      return;
    }

    setIsSubmitting(true);
    try {
      const finalDepartment =
        department === '__NEW__' ? customDepartment.trim() : department;
      if (!finalDepartment) {
        toast.error('Please enter a department name');
        setIsSubmitting(false);
        return;
      }
      if (department === '__NEW__') {
        saveCustomDepartment(finalDepartment);
      }

      // 1. Create employee in Odoo 14 backend and local store
      const roleLabel = ONBOARDING_ROLES.find((r) => r.id === role)?.label || jobTitle.trim();
      const createRes = await createEmployee({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: password.trim(),
        role: role,
        roleLabel: roleLabel,
        job_title: jobTitle.trim(),
        department: finalDepartment,
        managerId: managerId ? Number(managerId) : null,
        manager: managerName,
        workMobile: phone.trim(),
        workingType,
        status: 'Active',
      });

      if (!createRes.success && createRes.error) {
        toast.error(createRes.error);
        setIsSubmitting(false);
        return;
      }

      // 2. Map selected hardware assets
      const assignedHardware = availableHardware
        .filter((h) => selectedHardwareIds.includes(h.id))
        .map((h) => ({
          id: h.id,
          name: h.name,
          category: h.category,
          serialNumber: h.serialNumber,
        }));

      // 3. Create Onboarding Tracking Record
      const onboardingRecord = createOnboardingRecord({
        employeeId: createRes.employee?.employee_id || null,
        employeeName: name.trim(),
        email: email.trim().toLowerCase(),
        jobTitle: jobTitle.trim(),
        department: finalDepartment,
        role,
        roleLabel,
        joiningDate,
        temporaryPassword: password.trim(),
        notes: notes.trim(),
        hardwareAssets: assignedHardware,
      });

      // 4. IT Hardware Notification Engine:
      // Notify IT immediately with a direct one-click link to allocate available stock to this new employee
      const newEmpId = createRes.employee?.employee_id || createRes.employee?.id || '';
      const cleanEmail = email.trim().toLowerCase();
      const assignActionUrl = `/it?tab=employees&assignEmpName=${encodeURIComponent(name.trim())}&assignEmpEmail=${encodeURIComponent(cleanEmail)}${newEmpId ? `&assignEmpId=${encodeURIComponent(newEmpId)}` : ''}&action=assign`;

      if (delegateToIt || assignedHardware.length === 0) {
        createNotification({
          title: `IT Hardware Needed: ${name.trim()}`,
          message: `New employee ${name.trim()} (${jobTitle.trim()} in ${department}) was onboarded. Click to assign available company equipment.`,
          type: 'it_hardware',
          targetRole: ['it_admin', 'it_officer', 'super_admin', 'cto'],
          actionUrl: assignActionUrl,
          metadata: {
            employeeId: newEmpId,
            employeeName: name.trim(),
            email: cleanEmail,
            department,
            jobTitle: jobTitle.trim(),
            joiningDate,
          },
        });
        toast.success(`Employee ${name.trim()} onboarded! IT Department notified to handover hardware.`);
      } else {
        createNotification({
          title: `IT Devices Pre-Selected: ${name.trim()}`,
          message: `HR pre-selected ${assignedHardware.length} devices for new joiner ${name.trim()} (${jobTitle.trim()}). Click to manage custody.`,
          type: 'it_hardware',
          targetRole: ['it_admin', 'it_officer', 'super_admin', 'cto'],
          actionUrl: assignActionUrl,
          metadata: {
            employeeId: newEmpId,
            employeeName: name.trim(),
            email: cleanEmail,
            department,
            jobTitle: jobTitle.trim(),
            joiningDate,
          },
        });
        toast.success(`Employee ${name.trim()} onboarded! Hardware allocated & email sent.`);
      }

      if (onEmployeeOnboarded) {
        onEmployeeOnboarded(onboardingRecord);
      }
      onClose();
    } catch (err) {
      console.error('Failed to create and onboard employee:', err);
      toast.error('Failed to provision employee in Odoo');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full my-6 flex flex-col max-h-[92vh] overflow-hidden text-slate-900 font-sans">
        {/* Header */}
        <div className="bg-[#F8FAFC] p-5 sm:p-6 flex items-center justify-between border-b border-orange-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white shadow-2xs flex items-center justify-center text-slate-800">
              <UserPlus size={20} className="text-slate-800" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Create Employee &amp; Start Onboarding
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Enter basic information and automatically send onboarding email to employee
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-black/5 hover:bg-black/10 text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Note Banner */}
          <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200/80 text-xs text-slate-700 leading-relaxed">
            <span className="font-bold text-slate-900">HR Provisioning Workflow:</span> Fill basic employment details below. The employee will receive an onboarding invitation email with login credentials to edit and complete their full profile (personal info, family, bank details, and document uploads).
          </div>

          {/* Section 1: Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Full Name <span className="text-slate-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Work Email Address <span className="text-slate-500">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="e.g. aarav.sharma@latitudetechnolabs.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Section 2: Job Title, Department & System Access Role */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Job Title / Designation <span className="text-slate-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. IT Support Desk Specialist"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Department <span className="text-slate-500">*</span>
              </label>
              <select
                value={department}
                onChange={(e) => {
                  const newDept = e.target.value;
                  setDepartment(newDept);
                  const lower = newDept.toLowerCase();
                  if (lower.includes('it') || lower.includes('infrastructure')) {
                    if (role === 'employee') setRole('it_officer');
                  } else if (lower === 'hr' || lower.includes('human')) {
                    if (role === 'employee') setRole('hr_officer');
                  }
                }}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
              >
                {availableDepts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="__NEW__">+ Add New Department...</option>
              </select>
              {department === '__NEW__' && (
                <input
                  type="text"
                  value={customDepartment}
                  onChange={(e) => setCustomDepartment(e.target.value)}
                  placeholder="Enter new department name..."
                  className="mt-2 w-full text-xs font-semibold text-slate-900 bg-white border border-orange-300 rounded-xl px-3.5 py-2 focus:outline-hidden focus:border-orange-500"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                System Access Role <span className="text-slate-500">*</span>
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
              >
                {ONBOARDING_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 2b: Compulsory Reporting Manager / Team Lead */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Reporting Manager / Team Lead{' '}
              {!['team_lead', 'project_manager'].includes(role) && (
                <span className="text-orange-600">*</span>
              )}
            </label>
            <select
              required={!['team_lead', 'project_manager'].includes(role)}
              value={managerId}
              onChange={(e) => {
                const val = e.target.value;
                setManagerId(val);
                const found = managerOptions.find(
                  (m) => String(m.employee_id || m.id) === String(val)
                );
                setManagerName(found ? found.name : '');
              }}
              className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400 cursor-pointer"
            >
              <option value="">-- Select Reporting Manager / Team Lead --</option>
              {managerOptions.map((m) => (
                <option key={m.employee_id || m.id} value={m.employee_id || m.id}>
                  {m.name} ({m.roleLabel})
                </option>
              ))}
            </select>
          </div>

          {/* Section 3: Phone & Joining Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Work Mobile / Phone
              </label>
              <input
                type="text"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Joining Date <span className="text-slate-500">*</span>
              </label>
              <input
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Working Type
              </label>
              <select
                value={workingType}
                onChange={(e) => setWorkingType(e.target.value)}
                className="w-full text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
              >
                <option value="Hybrid (Full-Time)">Hybrid (Full-Time)</option>
                <option value="On-Site (Full-Time)">On-Site (Full-Time)</option>
                <option value="Remote (Full-Time)">Remote (Full-Time)</option>
                <option value="Contract / Consultant">Contract / Consultant</option>
              </select>
            </div>
          </div>

          {/* Section 4: Initial Password & Auto-Generate */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Initial Temporary Password <span className="text-slate-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleGeneratePassword}
                className="text-[11px] font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
              >
                <Sparkles size={12} />
                <span>Auto Generate</span>
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Temporary login password"
                className="w-full text-xs font-mono font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 focus:outline-hidden focus:bg-white focus:border-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* Section 5: Assign IT Hardware Products & Inventory */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Laptop size={14} className="text-slate-700" />
                <span>IT Hardware Products Provisioning</span>
              </label>
              <span className="text-[11px] text-slate-500 font-semibold">
                Available in IT Depot: {availableHardware.length} units
              </span>
            </div>

            {/* Handover to IT Department Option */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 flex items-start gap-3">
              <input
                type="checkbox"
                id="delegateToItCheckbox"
                checked={delegateToIt}
                onChange={(e) => {
                  setDelegateToIt(e.target.checked);
                  if (e.target.checked) setSelectedHardwareIds([]);
                }}
                className="mt-0.5 w-4 h-4 rounded text-slate-900 border-slate-300 focus:ring-0 cursor-pointer"
              />
              <label htmlFor="delegateToItCheckbox" className="min-w-0 flex-1 cursor-pointer">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <span>Handover Device Selection & Allocation to IT Support</span>
                  <span className="text-[10px] px-2 py-0.2 rounded-full bg-orange-50 text-orange-700 border border-orange-200 font-bold">
                    Recommended for HR
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  HR does not need to guess device models. When checked, the IT Officer receives an instant notification to allocate and handover the appropriate laptop, mouse, keyboard, and screen from depot stock upon arrival.
                </p>
              </label>
            </div>

            {/* If HR wants to manually select: Step-by-step category-first filtered view */}
            {!delegateToIt && (
              <div className="space-y-2.5 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700">
                    Step-by-step Hardware Picker ({selectedHardwareIds.length} Selected):
                  </span>
                  {selectedHardwareIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedHardwareIds([])}
                      className="text-[10px] text-slate-600 font-bold hover:underline cursor-pointer"
                    >
                      Clear Selection
                    </button>
                  )}
                </div>

                {/* Category Filter Tabs: First Laptops, then Mouse, then Keyboard, then Screens, then Headphones, then Accessories */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {HARDWARE_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const itemsInCat = availableHardware.filter((h) => {
                      if (cat.id === 'Monitor') return h.category === 'Monitor' || h.category === 'External Monitor';
                      if (cat.id === 'Accessory') return h.category === 'Accessory' || h.category === 'RAM';
                      return h.category === cat.id;
                    });
                    const selectedInCat = itemsInCat.filter((h) => selectedHardwareIds.includes(h.id)).length;
                    const isActive = hwCategoryFilter === cat.id;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setHwCategoryFilter(cat.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200/80'
                        }`}
                      >
                        <Icon size={12} />
                        <span>{cat.label}</span>
                        <span
                          className={`text-[9.5px] px-1.5 py-0.2 rounded-md font-bold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : selectedInCat > 0
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {selectedInCat > 0 ? `${selectedInCat} selected` : itemsInCat.length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Category-Filtered Items List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1.5 bg-slate-50/60 rounded-2xl border border-slate-200/80">
                  {availableHardware.filter((h) => {
                    if (hwCategoryFilter === 'Monitor') return h.category === 'Monitor' || h.category === 'External Monitor';
                    if (hwCategoryFilter === 'Accessory') return h.category === 'Accessory' || h.category === 'RAM';
                    return h.category === hwCategoryFilter;
                  }).length === 0 ? (
                    <div className="col-span-2 text-center text-xs text-slate-400 py-4 bg-white rounded-xl">
                      No {HARDWARE_CATEGORIES.find((c) => c.id === hwCategoryFilter)?.label || 'items'} currently in stock in IT inventory.
                    </div>
                  ) : (
                    availableHardware
                      .filter((h) => {
                        if (hwCategoryFilter === 'Monitor') return h.category === 'Monitor' || h.category === 'External Monitor';
                        if (hwCategoryFilter === 'Accessory') return h.category === 'Accessory' || h.category === 'RAM';
                        return h.category === hwCategoryFilter;
                      })
                      .map((item) => {
                        const isChecked = selectedHardwareIds.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            onClick={() => toggleHardware(item.id)}
                            className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-2.5 ${
                              isChecked
                                ? 'bg-orange-50 border-orange-400 text-slate-900 font-bold'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 text-slate-900 focus:ring-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-bold text-slate-900 truncate">{item.name}</span>
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-100 font-mono text-slate-600 border border-slate-200 shrink-0">
                                  {item.category}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
                                SN: {item.serialNumber} &bull; {item.condition}
                              </div>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Section 6: Email Dispatch Toggle & Notes */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="w-4 h-4 rounded-md border-slate-300 text-orange-600 focus:ring-0 cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-800">
                Send Onboarding Process Email immediately to employee's email ID
              </span>
            </label>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Welcome Message / Onboarding Notes (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Welcome to the squad! Please reach out to HR for your workstation credentials."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-hidden focus:bg-white focus:border-slate-400 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black bg-orange-600 hover:bg-orange-700 text-white shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              <span>{isSubmitting ? 'Provisioning...' : 'Create Employee & Send Onboarding Email'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
