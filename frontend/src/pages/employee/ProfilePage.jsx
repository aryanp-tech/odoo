// src/pages/employee/ProfilePage.jsx
// Executive Employee Profile with Work Information (Location, Approvers, Schedule),
// Personal Documents Upload (Aadhaar, PAN, 10th, 12th, Graduation), and Checklist

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Sidebar from '../../components/layout/Sidebar';
import TopNavbar from '../../components/layout/TopNavbar';
import { getStoredSession, saveSession } from '../../services/authService';
import { callOdooKw, apiSlice } from '../../services/api/apiSlice';
import {
  getAllEmployees,
  getOnboardingRecords,
  updateOnboardingRecord,
} from '../../services/employeeService';
import {
  Camera,
  Award,
  CheckCircle2,
  Edit3,
  Save,
  Sparkles,
  User,
  FileText,
  GraduationCap,
  FileCheck,
  FileUp,
  Download,
  Eye,
  Trash,
  ShieldCheck,
  IdCard,
  Check,
  X,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const sessionUser = getStoredSession() || {};
  const fileInputRef = useRef(null);

  // Active tab defaults to 'work' matching Odoo 14 employee form
  const [activeTab, setActiveTab] = useState('work');
  const [isEditing, setIsEditing] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  // Live profile data matching Odoo 14 employee form view
  const initialLocalEmp = getAllEmployees().find(
    (l) =>
      (sessionUser?.email && (l.email || '').toLowerCase() === sessionUser.email.toLowerCase()) ||
      (sessionUser?.employee_id && String(l.employee_id) === String(sessionUser.employee_id))
  );
  const initialManager =
    initialLocalEmp?.manager && initialLocalEmp.manager !== 'Leadership Board'
      ? initialLocalEmp.manager
      : 'Unassigned (HR / Leadership)';

  const [profile, setProfile] = useState({
    photo: sessionUser?.photo || '',
    workMobile: '',
    workPhone: '',
    workEmail: sessionUser?.email || '',
    workingType: 'Hybrid (Full-Time)',
    department: sessionUser?.department || 'Engineering & Cloud Systems',
    manager: initialManager,
    coach: 'Leadership Board',
    readOnly: true,
    probation: false,
    mentorName: '',
    techLead: '',

    // Location & Work Address (exact from Odoo 14)
    workAddressCompany: 'Latitude Technolabs Pvt Ltd',
    workAddressStreet: 'Siddhi Vinayak Towers, A 213, Sarkhej - Gandhinagar Hwy, near Kataria Arcade, behind Adani CNG Pump,',
    workAddressArea: 'Makarba',
    workAddressCityPin: 'Ahmedabad, 380051',
    workAddressState: 'Gujarat GJ',
    workAddressCountry: 'India',
    workLocation: '',

    // Approvers (exact from Odoo 14)
    timeOffApprover: initialManager,

    // Schedule (exact from Odoo 14)
    workingSchedule: 'Standard 40 hours/week',
    timezone: 'Asia/Calcutta',

    // Private Info
    privateAddress: 'Ahmedabad, Gujarat, India',
    privateEmail: sessionUser?.email || '',
    privatePhone: '',
    bankAccountNumber: '',
    pfAccount: true,
    universalAccountNo: '',
    bloodGroup: '',
    dateOfFormFilling: '',
    identificationNo: '',
    identificationId: '',
    panNo: '',
    kmHomeWork: '0',
    passportNo: '',
    nationality: '',
    gender: 'Male',
    dateOfBirth: '',
    placeOfBirth: '',
    countryOfBirth: '',
    maritalStatus: 'Single',
    childrenCount: '0',
    emergencyName: '',
    emergencyPhone: '',
    visaNo: '',
    workPermitNo: '',
    visaExpireDate: '',
    certificateLevel: '',
    studyField: '',
    studySchool: '',
    employeeType: 'Regular Full-Time',
    badgeId: sessionUser?.badge_id || '6APX-77402',
    pinCode: '••••',
    jobPosition: sessionUser?.job_title || 'Software Engineer',
    noticePeriod: '60 Days',
  });

  const [editForm, setEditForm] = useState(profile);

  // 5 Personal Documents required by company
  const DOCUMENT_SLOTS = [
    {
      key: 'aadhar_card',
      title: 'Aadhaar Card',
      category: 'Govt. Identity Proof',
      desc: 'UIDAI Issued Unique Identification Card (Front & Back)',
      icon: IdCard,
      color: 'bg-orange-50 text-orange-600 border-orange-200',
    },
    {
      key: 'pan_card',
      title: 'PAN Card',
      category: 'Tax Identification',
      desc: 'Permanent Account Number Card issued by Income Tax Dept.',
      icon: ShieldCheck,
      color: 'bg-orange-50 text-orange-600 border-orange-200',
    },
    {
      key: 'marksheet_10',
      title: '10th Marksheet',
      category: 'Secondary Education',
      desc: 'Class 10th / SSC Board Examination Certificate & Marksheet',
      icon: Award,
      color: 'bg-orange-50 text-orange-700 border-orange-200',
    },
    {
      key: 'marksheet_12',
      title: '12th Marksheet',
      category: 'Higher Secondary',
      desc: 'Class 12th / HSC Board Examination Certificate & Marksheet',
      icon: Award,
      color: 'bg-orange-50 text-orange-600 border-orange-200',
    },
    {
      key: 'graduation_marksheet',
      title: 'Graduation Marksheet / Degree',
      category: 'University Degree',
      desc: 'Bachelor’s Degree Certificate or Consolidated Final Marksheet',
      icon: GraduationCap,
      color: 'bg-orange-50 text-orange-600 border-orange-200',
    },
  ];

  const [uploadedDocs, setUploadedDocs] = useState({});

  // Checklist items
  const [checklistItems, setChecklistItems] = useState([
    { id: 'c1', label: 'Signed Employment Agreement & Offer Letter', completed: true },
    { id: 'c2', label: 'Government ID Proofs (Aadhaar & PAN Card)', completed: false },
    { id: 'c3', label: 'Academic Credentials (10th, 12th & Graduation Marksheet)', completed: false },
    { id: 'c4', label: 'Bank Mandate & Direct Deposit Setup', completed: true },
    { id: 'c5', label: 'Information Security & Non-Disclosure Agreement (NDA)', completed: true },
    { id: 'c6', label: 'Emergency Contact & Health Declaration Form', completed: true },
    { id: 'c7', label: 'IT Hardware & Workstation Asset Handover', completed: true },
  ]);

  // Load real employee profile, documents, badges, and equipment from Odoo backend
  useEffect(() => {
    async function loadLiveEmployeeData() {
      try {
        const stored = getStoredSession();
        const empId = stored.employee_id || 3;

        // 1. Fetch core hr.employee fields first (always safe across all user roles)
        let empRecords = await callOdooKw('hr.employee', 'search_read', [[['id', '=', empId]]], {
          fields: [
            'id',
            'name',
            'work_email',
            'work_phone',
            'mobile_phone',
            'department_id',
            'job_title',
            'work_location',
            'parent_id',
            'coach_id',
          ],
        });

        // 1b. Best-effort fetch of extended custom hr.employee fields
        if (Array.isArray(empRecords) && empRecords.length > 0) {
          try {
            const extraRecords = await callOdooKw('hr.employee', 'search_read', [[['id', '=', empId]]], {
              fields: [
                'working_type',
                'probabtion',
                'mentor_id',
                'lead_id',
                'pf_account',
                'uan',
                'pan_no',
                'identification_id',
                'barcode',
                'emergency_contact',
                'emergency_phone',
                'pin',
                'blood_group',
                'aadhar_no',
                'gender',
                'marital',
                'birthday',
                'passport_id',
                'country_id',
                'place_of_birth',
                'country_of_birth',
                'children',
                'visa_no',
                'permit_no',
                'visa_expire',
                'certificate',
                'study_field',
                'study_school',
                'km_home_work',
                'bank_account_id',
              ],
            });
            if (Array.isArray(extraRecords) && extraRecords.length > 0) {
              empRecords = [{ ...empRecords[0], ...extraRecords[0] }];
            }
          } catch (extraErr) {
            console.warn('Extended hr.employee fields skipped:', extraErr);
          }
        }

        if (Array.isArray(empRecords) && empRecords.length > 0) {
          const emp = empRecords[0];
          let localSaved = {};
          try {
            const rawLocal = localStorage.getItem('portal_employee_profile_v2');
            if (rawLocal) localSaved = JSON.parse(rawLocal) || {};
          } catch {
            // ignore
          }

          const localMatch = getAllEmployees().find(
            (l) =>
              (stored.email && (l.email || '').toLowerCase() === stored.email.toLowerCase()) ||
              (emp.id && String(l.employee_id) === String(emp.id))
          );
          const resolvedManager = Array.isArray(emp.parent_id)
            ? emp.parent_id[1]
            : (localMatch?.manager && localMatch.manager !== 'Leadership Board'
                ? localMatch.manager
                : 'Unassigned (HR / Leadership)');

          const loaded = {
            photo: stored.photo || '',
            workMobile: emp.mobile_phone || '',
            workPhone: emp.work_phone || '',
            workEmail: emp.work_email || stored.email || '',
            workingType: emp.working_type || 'Hybrid (Full-Time)',
            department: Array.isArray(emp.department_id) ? emp.department_id[1] : (stored.department || 'Engineering & Cloud Systems'),
            manager: resolvedManager,
            coach: Array.isArray(emp.coach_id) ? emp.coach_id[1] : 'Leadership Board',
            readOnly: true,
            probation: Boolean(emp.probabtion),
            mentorName: Array.isArray(emp.mentor_id) ? emp.mentor_id[1] : '',
            techLead: Array.isArray(emp.lead_id) ? emp.lead_id[1] : '',

            workAddressCompany: 'Latitude Technolabs Pvt Ltd',
            workAddressStreet: 'Siddhi Vinayak Towers, A 213, Sarkhej - Gandhinagar Hwy, near Kataria Arcade, behind Adani CNG Pump,',
            workAddressArea: 'Makarba',
            workAddressCityPin: 'Ahmedabad, 380051',
            workAddressState: 'Gujarat GJ',
            workAddressCountry: 'India',
            workLocation: emp.work_location || '',

            timeOffApprover: resolvedManager,

            workingSchedule: 'Standard 40 hours/week',
            timezone: 'Asia/Calcutta',

            privateAddress: localSaved.privateAddress || 'Ahmedabad, Gujarat, India',
            privateEmail: emp.work_email || localSaved.privateEmail || stored.email || '',
            privatePhone: emp.mobile_phone || localSaved.privatePhone || '',
            bankAccountNumber: Array.isArray(emp.bank_account_id) ? emp.bank_account_id[1] : (localSaved.bankAccountNumber || ''),
            pfAccount: emp.pf_account !== undefined ? Boolean(emp.pf_account) : Boolean(localSaved.pfAccount),
            universalAccountNo: emp.uan || localSaved.universalAccountNo || '',
            bloodGroup: emp.blood_group || localSaved.bloodGroup || '',
            dateOfFormFilling: localSaved.dateOfFormFilling || '',
            identificationNo: emp.aadhar_no || localSaved.identificationNo || '',
            identificationId: emp.identification_id || localSaved.identificationId || '',
            panNo: emp.pan_no || localSaved.panNo || '',
            kmHomeWork: emp.km_home_work !== undefined && emp.km_home_work !== false ? String(emp.km_home_work) : (localSaved.kmHomeWork || '0'),
            passportNo: emp.passport_id || localSaved.passportNo || '',
            nationality: Array.isArray(emp.country_id) ? emp.country_id[1] : (localSaved.nationality || ''),
            gender: emp.gender === 'male' ? 'Male' : emp.gender === 'female' ? 'Female' : (localSaved.gender || 'Other'),
            dateOfBirth: emp.birthday || localSaved.dateOfBirth || '',
            placeOfBirth: emp.place_of_birth || localSaved.placeOfBirth || '',
            countryOfBirth: Array.isArray(emp.country_of_birth) ? emp.country_of_birth[1] : (localSaved.countryOfBirth || ''),
            maritalStatus: emp.marital ? (emp.marital.charAt(0).toUpperCase() + emp.marital.slice(1)) : (localSaved.maritalStatus || 'Single'),
            childrenCount: emp.children !== undefined && emp.children !== false ? String(emp.children) : (localSaved.childrenCount || '0'),
            emergencyName: emp.emergency_contact || localSaved.emergencyName || '',
            emergencyPhone: emp.emergency_phone || localSaved.emergencyPhone || '',
            visaNo: emp.visa_no || localSaved.visaNo || '',
            workPermitNo: emp.permit_no || localSaved.workPermitNo || '',
            visaExpireDate: emp.visa_expire || localSaved.visaExpireDate || '',
            certificateLevel: emp.certificate ? (emp.certificate.charAt(0).toUpperCase() + emp.certificate.slice(1)) : (localSaved.certificateLevel || ''),
            studyField: emp.study_field || localSaved.studyField || '',
            studySchool: emp.study_school || localSaved.studySchool || '',
            employeeType: 'Regular Full-Time',
            badgeId: emp.barcode || stored.badge_id || `6APX-774${String(emp.id).padStart(2, '0')}`,
            pinCode: emp.pin || '••••',
            jobPosition: emp.job_title || stored.job_title || 'Software Engineer',
            noticePeriod: '60 Days',
          };
          setProfile(loaded);
          setEditForm(loaded);
        }

        // 2. Fetch documents from localStorage & Odoo ir.attachment
        try {
          const storedDocs = localStorage.getItem(`latitude_emp_docs_${empId}`);
          if (storedDocs) {
            setUploadedDocs(JSON.parse(storedDocs));
          }
        } catch {
          // ignore
        }
      } catch (err) {
        console.warn('Live profile fetch warning:', err);
      }
    }
    loadLiveEmployeeData();
  }, []);

  // Update checklist completion dynamically based on uploaded documents
  useEffect(() => {
    const hasAadhaar = Boolean(uploadedDocs['aadhar_card']);
    const hasPan = Boolean(uploadedDocs['pan_card']);
    const has10 = Boolean(uploadedDocs['marksheet_10']);
    const has12 = Boolean(uploadedDocs['marksheet_12']);
    const hasGrad = Boolean(uploadedDocs['graduation_marksheet']);

    setChecklistItems((prev) =>
      prev.map((item) => {
        if (item.id === 'c2') return { ...item, completed: hasAadhaar && hasPan };
        if (item.id === 'c3') return { ...item, completed: has10 && has12 && hasGrad };
        return item;
      })
    );
  }, [uploadedDocs]);

  const handleStartEdit = () => {
    setEditForm(profile);
    setIsEditing(true);
  };

  const handleInputChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image file size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      setEditForm((prev) => ({ ...prev, photo: dataUrl }));
      setProfile((prev) => {
        const updated = { ...prev, photo: dataUrl };
        try {
          localStorage.setItem('portal_employee_profile_v2', JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });

      const current = getStoredSession();
      saveSession({ ...current, photo: dataUrl });
      toast.success('Employee photo updated successfully!');
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setEditForm((prev) => ({ ...prev, photo: '' }));
    setProfile((prev) => {
      const updated = { ...prev, photo: '' };
      try {
        localStorage.setItem('portal_employee_profile_v2', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    const current = getStoredSession();
    const { photo: _photo, ...rest } = current;
    saveSession(rest);
    toast.success('Employee photo removed');
  };

  const handleSaveProfile = async () => {
    setProfile(editForm);
    const current = getStoredSession() || {};
    const empId = current.employee_id || 3;

    try {
      localStorage.setItem('portal_employee_profile_v2', JSON.stringify(editForm));
      // Persist birthday override keyed by employee_id for Upcoming Birthdays card
      const bdayRaw = localStorage.getItem('latitude_employee_birthdays_v1');
      const bdayMap = bdayRaw ? JSON.parse(bdayRaw) : {};
      if (editForm.dateOfBirth) {
        bdayMap[String(empId)] = {
          id: empId,
          name: current.name || sessionUser.name || 'Employee',
          role: editForm.jobPosition || current.job_title || 'Team Member',
          department: editForm.department || current.department || 'Latitude Techno Labs',
          birthday: editForm.dateOfBirth,
        };
      } else {
        delete bdayMap[String(empId)];
      }
      localStorage.setItem('latitude_employee_birthdays_v1', JSON.stringify(bdayMap));
    } catch {
      // ignore
    }

    saveSession({
      ...current,
      photo: editForm.photo,
      name: sessionUser.name,
      job_title: editForm.jobPosition || current.job_title,
    });

    // Best-effort sync of Private Information fields back to Odoo hr.employee
    try {
      const genderVal =
        editForm.gender === 'Male' ? 'male' : editForm.gender === 'Female' ? 'female' : 'other';
      const maritalVal = editForm.maritalStatus
        ? editForm.maritalStatus.toLowerCase()
        : false;
      const certVal = editForm.certificateLevel
        ? editForm.certificateLevel.toLowerCase()
        : false;

      await callOdooKw('hr.employee', 'write', [
        [empId],
        {
          mobile_phone: editForm.privatePhone || false,
          pf_account: Boolean(editForm.pfAccount),
          uan: editForm.universalAccountNo || false,
          blood_group: editForm.bloodGroup || false,
          pan_no: editForm.panNo || false,
          aadhar_no: editForm.identificationNo || false,
          identification_id: editForm.identificationId || false,
          km_home_work: Number(editForm.kmHomeWork) || 0,
          passport_id: editForm.passportNo || false,
          gender: genderVal,
          birthday: editForm.dateOfBirth || false,
          place_of_birth: editForm.placeOfBirth || false,
          marital: maritalVal,
          children: Number(editForm.childrenCount) || 0,
          emergency_contact: editForm.emergencyName || false,
          emergency_phone: editForm.emergencyPhone || false,
          visa_no: editForm.visaNo || false,
          permit_no: editForm.workPermitNo || false,
          visa_expire: editForm.visaExpireDate || false,
          certificate: certVal,
          study_field: editForm.studyField || false,
          study_school: editForm.studySchool || false,
        },
      ]);
    } catch {
      // Non-HR users may have read-only ACL on some hr.employee fields; local cache still persists
    }

    dispatch(apiSlice.util.invalidateTags(['Dashboard']));
    setIsEditing(false);
    toast.success('Employee profile updated successfully!');

    // Update Onboarding Record if active
    if (onboardingRecord) {
      const nextStatus = onboardingMetrics.percent >= 80 ? 'submitted' : 'in_progress';
      updateOnboardingRecord(onboardingRecord.id, {
        completionPercent: onboardingMetrics.percent,
        status: nextStatus,
      });
    }
  };

  const handleSubmitOnboardingProfile = () => {
    if (onboardingRecord) {
      updateOnboardingRecord(onboardingRecord.id, {
        completionPercent: 100,
        status: 'submitted',
      });
      toast.success('🎉 Congratulations! Your onboarding profile has been submitted to HR for final sign-off!');
    } else {
      toast.success('🎉 Profile details saved and submitted to HR!');
    }
  };

  const handleCancelEdit = () => {
    setEditForm(profile);
    setIsEditing(false);
  };

  // Upload handler for Personal Documents (Aadhaar, PAN, 10th, 12th, Graduation)
  const handleUploadDocument = async (docKey, file) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File size exceeds 15MB limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result;
      const base64Data = typeof dataUrl === 'string' && dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      const empId = sessionUser?.employee_id || 3;

      let odooAttId = null;
      try {
        odooAttId = await callOdooKw('ir.attachment', 'create', [{
          name: `${docKey}_${file.name}`,
          datas: base64Data,
          type: 'binary',
          res_model: 'hr.employee',
          res_id: empId,
          mimetype: file.type || 'application/pdf',
        }]);
      } catch (err) {
        console.warn('Odoo ir.attachment sync fallback:', err);
      }

      const docInfo = {
        fileName: file.name,
        fileSize: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
        uploadDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        dataUrl,
        mimetype: file.type || 'application/pdf',
        odooId: odooAttId,
      };

      setUploadedDocs((prev) => {
        const next = { ...prev, [docKey]: docInfo };
        try {
          localStorage.setItem(`latitude_emp_docs_${empId}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      toast.success(`${file.name} uploaded successfully!`);
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteDocument = async (docKey) => {
    const doc = uploadedDocs[docKey];
    if (doc?.odooId) {
      try {
        await callOdooKw('ir.attachment', 'unlink', [[doc.odooId]]);
      } catch (err) {
        console.warn('Odoo attachment delete warning:', err);
      }
    }

    setUploadedDocs((prev) => {
      const next = { ...prev };
      delete next[docKey];
      const empId = sessionUser?.employee_id || 3;
      try {
        localStorage.setItem(`latitude_emp_docs_${empId}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    toast.success('Document deleted successfully');
  };

  // Personal Information Completion %
  const currentData = isEditing ? editForm : profile;
  const personalFields = [
    Boolean(currentData.privateAddress && currentData.privateAddress.trim()),
    Boolean(currentData.privateEmail && currentData.privateEmail.trim()),
    Boolean(currentData.privatePhone && currentData.privatePhone.trim()),
    Boolean(currentData.pfAccount),
    Boolean(currentData.universalAccountNo && currentData.universalAccountNo.trim()),
    Boolean(currentData.identificationNo && currentData.identificationNo.trim()),
  ];
  const filledCount = personalFields.filter(Boolean).length;
  const personalInfoPercent = Math.round((filledCount / personalFields.length) * 100);

  // Exact tabs matching Odoo 14 Employee Form + Personal Documents
  const TABS = [
    { id: 'work', label: 'Work Information' },
    { id: 'private', label: 'Private Information' },
    { id: 'documents', label: `Personal Documents (${Object.keys(uploadedDocs).length}/5)` },
    { id: 'hr', label: 'HR Settings' },
    { id: 'checklist', label: 'Checklist' },
  ];

  // Onboarding matching record for logged-in user
  const onboardingRecord = useMemo(() => {
    const list = getOnboardingRecords();
    const userEmail = (sessionUser.email || '').toLowerCase();
    const userName = (sessionUser.name || '').toLowerCase();
    return list.find(
      (r) =>
        r.email.toLowerCase() === userEmail ||
        r.employeeName.toLowerCase() === userName ||
        String(r.employeeId) === String(sessionUser.employee_id)
    ) || null;
  }, [sessionUser]);

  // Dynamic Onboarding Completion Checklist
  const onboardingMetrics = useMemo(() => {
    const personalDone = Boolean(editForm.gender && editForm.dateOfBirth && editForm.maritalStatus);
    const emergencyDone = Boolean(editForm.emergencyName && editForm.emergencyPhone && editForm.privateAddress);
    const bankDone = Boolean(editForm.panNo || editForm.universalAccountNo || editForm.identificationNo);
    const idDocsDone = Boolean(uploadedDocs['aadhar_card'] || uploadedDocs['pan_card']);
    const acadDocsDone = Boolean(
      uploadedDocs['marksheet_10'] || uploadedDocs['marksheet_12'] || uploadedDocs['graduation_marksheet']
    );

    const steps = [
      { id: 'basic', label: 'Basic Employment Information (HR Seeded)', completed: true },
      { id: 'personal', label: 'Personal & Demographic Details (DOB, Gender, Marital Status)', completed: personalDone },
      { id: 'emergency', label: 'Emergency Contacts & Address Details', completed: emergencyDone },
      { id: 'bank', label: 'Bank Account & UAN / PF Records', completed: bankDone },
      { id: 'idDocs', label: 'Government Identity Proofs (Aadhaar / PAN)', completed: idDocsDone },
      { id: 'acadDocs', label: 'Educational Certificates (10th / 12th / Degree)', completed: acadDocsDone },
    ];

    const completedCount = steps.filter((s) => s.completed).length;
    const percent = Math.round((completedCount / steps.length) * 100);

    return { steps, percent, isFullyComplete: percent === 100 };
  }, [editForm, uploadedDocs]);

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex text-slate-800 font-sans antialiased">
      {/* 1. Sidebar */}
      <Sidebar activeTab="profile" />

      {/* 2. Main Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-y-auto">
        <TopNavbar />

        <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* Top Breadcrumb & Action Controls */}
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500 font-medium">
              <span className="text-slate-400">Employees / </span>
              <span className="font-bold text-slate-800">{sessionUser.name || 'Aryan Patel'}</span>
            </div>

            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <Save size={14} />
                    <span>Save Changes</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-orange-600 hover:border-orange-300 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  <Edit3 size={14} />
                  <span>Edit Profile</span>
                </button>
              )}
            </div>
          </div>

          {/* ONBOARDING PROFILE COMPLETION BANNER */}
          {onboardingMetrics.percent < 100 && (
            <div className="bg-[#FDF1E6] rounded-3xl p-6 border border-[#F5D5B8] shadow-sm space-y-4 text-[#0F172A]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-white shadow-2xs border border-[#F5D5B8] flex items-center justify-center text-[#F28C28] shrink-0">
                    <Sparkles size={22} className="text-[#F28C28]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-white text-slate-900 border border-[#F5D5B8] shadow-2xs">
                        Employee Onboarding
                      </span>
                      <span className="text-xs text-slate-400 font-semibold">•</span>
                      <span className="text-xs font-bold text-slate-800">
                        Profile Completion: {onboardingMetrics.percent}%
                      </span>
                      {onboardingRecord?.status === 'submitted' && (
                        <span className="text-[10px] font-bold text-orange-800 bg-white px-2 py-0.5 rounded-md border border-orange-200">
                          Submitted to HR
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-[#0F172A] tracking-tight mt-1">
                      Welcome to Latitude TechnoLabs! Complete Your Official Employee Profile
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                      HR has seeded your basic employment information. Please complete your personal details, emergency contacts, bank &amp; PF records, and upload your educational &amp; ID documents.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={handleStartEdit}
                      className="px-4 py-2 rounded-xl bg-white hover:bg-orange-50 border border-slate-200 text-xs font-bold text-slate-900 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 size={14} />
                      <span>Edit My Profile</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSaveProfile}
                      className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save size={14} />
                      <span>Save Profile Details</span>
                    </button>
                  )}

                  {onboardingMetrics.percent >= 50 && (
                    <button
                      type="button"
                      onClick={handleSubmitOnboardingProfile}
                      className="px-4 py-2 rounded-xl bg-[#F28C28] hover:bg-[#E67E17] text-white text-xs font-black shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 size={14} />
                      <span>Submit to HR</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Progress Bar & Checklist */}
              <div className="space-y-2.5 pt-2 border-t border-[#F5D5B8]">
                <div className="w-full h-2.5 rounded-full bg-white overflow-hidden border border-[#F5D5B8]">
                  <div
                    className="h-full bg-[#F28C28] rounded-full transition-all duration-500"
                    style={{ width: `${onboardingMetrics.percent}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
                  {onboardingMetrics.steps.map((step) => (
                    <div key={step.id} className="flex items-center gap-1.5">
                      {step.completed ? (
                        <CheckCircle2 size={13} className="text-[#F28C28] shrink-0" />
                      ) : (
                        <span className="w-3 h-3 rounded-full border border-slate-400 shrink-0" />
                      )}
                      <span className={`truncate ${step.completed ? 'text-slate-900 font-bold' : 'text-slate-600'}`}>
                        {step.label.split('(')[0]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Main Profile Canvas Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 space-y-6">
            {/* Top Identity Block */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-5">
                {/* Avatar with Photo Upload */}
                <div className="relative group">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-orange-500 to-orange-600 text-white flex items-center justify-center font-black text-2xl shadow-md overflow-hidden ring-4 ring-orange-50">
                    {editForm.photo ? (
                      <img src={editForm.photo} alt={sessionUser.name} className="w-full h-full object-cover" />
                    ) : (
                      <span>{sessionUser.avatar_initials || 'AP'}</span>
                    )}
                  </div>

                  {/* Photo Actions Overlay */}
                  <div className="absolute inset-0 bg-slate-900/60 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title="Upload Photo"
                      className="p-1.5 rounded-lg bg-white/20 hover:bg-white text-white hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      <Camera size={14} />
                    </button>
                    {editForm.photo && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        title="Remove Photo"
                        className="p-1.5 rounded-lg bg-white/20 hover:bg-slate-600 text-white transition-colors cursor-pointer"
                      >
                        <Trash size={14} />
                      </button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </div>

                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                    {sessionUser.name || 'Aryan Patel'}
                  </h1>
                  <p className="text-xs font-semibold text-orange-600 mt-0.5">
                    {profile.jobPosition} • {profile.department}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                      <span>Active Full-Time</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      ID: #{String(sessionUser.employee_id || 18).padStart(3, '0')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Tabs Bar */}
            <div className="border-b border-slate-200 pt-1">
              <nav className="flex flex-wrap items-center gap-1 -mb-px">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'border-t border-l border-r border-[#E2E8F0] bg-[#F8FAFC] text-slate-900 rounded-t font-bold shadow-2xs'
                          : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* ============================================================== */}
            {/* TAB 1: WORK INFORMATION (Exact match to Odoo 14 Employee View)  */}
            {/* ============================================================== */}
            {activeTab === 'work' && (
              <div className="space-y-7 animate-in fade-in duration-150 text-xs py-2">
                {/* 1. Location */}
                <div className="space-y-3.5">
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    Location
                  </h3>

                  <div className="space-y-4 pt-1">
                    {/* Work Address */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start">
                      <span className="sm:col-span-3 font-bold text-slate-800 pt-0.5">
                        Work Address
                      </span>
                      <div className="sm:col-span-9 border-l border-slate-300 pl-4 text-slate-700 font-normal leading-relaxed">
                        <div className="font-semibold text-slate-900">{profile.workAddressCompany}</div>
                        <div>{profile.workAddressStreet}</div>
                        <div>{profile.workAddressArea}</div>
                        <div>{profile.workAddressCityPin}</div>
                        <div>{profile.workAddressState}</div>
                        <div>{profile.workAddressCountry}</div>
                      </div>
                    </div>

                    {/* Work Location */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
                      <span className="sm:col-span-3 font-bold text-slate-800">
                        Work Location
                      </span>
                      <div className="sm:col-span-9 border-l border-slate-300 pl-4">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.workLocation}
                            onChange={(e) => handleInputChange('workLocation', e.target.value)}
                            placeholder="e.g. LatitudeTechnoLabs HQ, Makarba"
                            className="w-full max-w-md px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                          />
                        ) : (
                          <span className="text-slate-800 font-medium">
                            {profile.workLocation || <span className="text-slate-300 italic">None specified</span>}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Approvers */}
                <div className="space-y-3.5 pt-2">
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    Approvers
                  </h3>

                  <div className="space-y-3 pt-1">
                    {/* Reporting Manager */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
                      <span className="sm:col-span-3 font-bold text-slate-800">
                        Reporting Manager
                      </span>
                      <div className="sm:col-span-9 border-l border-slate-300 pl-4">
                        <span className="text-slate-900 font-semibold">
                          {profile.manager || 'Unassigned (HR / Leadership)'}
                        </span>
                      </div>
                    </div>

                    {/* Time Off */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
                      <span className="sm:col-span-3 font-bold text-slate-800">
                        Time Off
                      </span>
                      <div className="sm:col-span-9 border-l border-slate-300 pl-4">
                        <span className="text-slate-900 font-semibold">
                          {profile.manager || 'Unassigned (HR / Leadership)'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Schedule */}
                <div className="space-y-3.5 pt-2">
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    Schedule
                  </h3>

                  <div className="space-y-3 pt-1">
                    {/* Working Hours */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
                      <span className="sm:col-span-3 font-bold text-slate-800">
                        Working Hours
                      </span>
                      <div className="sm:col-span-9 border-l border-slate-300 pl-4">
                        <span className="text-slate-700 font-normal">
                          {profile.workingSchedule || 'Standard 40 hours/week'}
                        </span>
                      </div>
                    </div>

                    {/* Timezone */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
                      <span className="sm:col-span-3 font-bold text-slate-800">
                        Timezone
                      </span>
                      <div className="sm:col-span-9 border-l border-slate-300 pl-4">
                        <span className="text-slate-700 font-normal">
                          {profile.timezone || 'Asia/Calcutta'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 2: PERSONAL DOCUMENTS UPLOAD (Aadhaar, PAN, 10th, 12th, Grad)*/}
            {/* ============================================================== */}
            {activeTab === 'documents' && (
              <div className="space-y-6 animate-in fade-in duration-150 text-xs py-2">
                {/* Header Banner */}
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-orange-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                      <FileCheck size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 leading-tight">
                        Personal &amp; Educational Documents
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Upload your KYC identity documents and academic marksheets for Latitude HR verification
                      </p>
                    </div>
                  </div>

                  <span className="px-3 py-1 rounded-lg bg-white border border-orange-200 text-orange-700 font-bold text-xs self-start sm:self-auto shadow-2xs">
                    {Object.keys(uploadedDocs).length} of {DOCUMENT_SLOTS.length} Uploaded
                  </span>
                </div>

                {/* Document Slots Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {DOCUMENT_SLOTS.map((slot) => {
                    const doc = uploadedDocs[slot.key];
                    const Icon = slot.icon;
                    const isUploaded = Boolean(doc);

                    return (
                      <div
                        key={slot.key}
                        className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                          isUploaded
                            ? 'bg-white border-orange-200 shadow-xs ring-1 ring-orange-400'
                            : 'bg-slate-50/60 border-slate-200/90 hover:bg-white hover:border-orange-300'
                        }`}
                      >
                        <div>
                          {/* Top Tag & Status */}
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                              {slot.category}
                            </span>
                            {isUploaded ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                                <CheckCircle2 size={11} />
                                <span>Uploaded</span>
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                                Pending Upload
                              </span>
                            )}
                          </div>

                          {/* Icon & Title */}
                          <div className="flex items-start gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${slot.color}`}>
                              <Icon size={20} />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-sm font-bold text-slate-900 leading-snug">
                                {slot.title}
                              </h4>
                              <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                                {slot.desc}
                              </p>
                            </div>
                          </div>

                          {/* File Details (If Uploaded) */}
                          {isUploaded && (
                            <div className="mt-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText size={15} className="text-orange-600 shrink-0" />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-800 truncate">
                                    {doc.fileName}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {doc.fileSize} • Uploaded on {doc.uploadDate}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          {isUploaded ? (
                            <>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPreviewDoc({ ...doc, title: slot.title })}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs transition-colors cursor-pointer"
                                >
                                  <Eye size={13} />
                                  <span>View</span>
                                </button>
                                <a
                                  href={doc.dataUrl}
                                  download={doc.fileName}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                                >
                                  <Download size={13} />
                                  <span>Download</span>
                                </a>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 font-semibold text-xs cursor-pointer transition-colors">
                                  <FileUp size={13} />
                                  <span>Replace</span>
                                  <input
                                    type="file"
                                    accept=".pdf,.png,.jpg,.jpeg"
                                    onChange={(e) => handleUploadDocument(slot.key, e.target.files?.[0])}
                                    className="hidden"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDocument(slot.key)}
                                  title="Delete Document"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-orange-50 transition-colors cursor-pointer"
                                >
                                  <Trash size={14} />
                                </button>
                              </div>
                            </>
                          ) : (
                            <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs transition-colors cursor-pointer shadow-xs">
                              <FileUp size={14} />
                              <span>Upload {slot.title}</span>
                              <input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) => handleUploadDocument(slot.key, e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB: PRIVATE INFORMATION                                       */}
            {/* ============================================================== */}
            {activeTab === 'private' && (
              <div className="space-y-6 animate-in fade-in duration-150 text-xs py-2">
                {/* Personal Information Progress & Quick Actions */}
                <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      {personalInfoPercent}%
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">
                        Personal Information Completion ({filledCount} of {personalFields.length} completed)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Government identification, KYC credentials, and emergency details
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('documents')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-orange-200 text-orange-700 font-bold text-xs hover:bg-orange-50 transition-colors cursor-pointer self-start sm:self-auto shadow-2xs"
                  >
                    <FileCheck size={13} />
                    <span>Upload Documents</span>
                    <ChevronRight size={13} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                  {[
                    {
                      title: 'Private Contact',
                      icon: User,
                      fields: [
                        { key: 'privateAddress', label: 'Address', placeholder: 'City, State, Country' },
                        { key: 'privateEmail', label: 'Email', type: 'email', placeholder: 'personal@domain.com' },
                        { key: 'privatePhone', label: 'Phone', placeholder: '+91 98765 43210' },
                        { key: 'bankAccountNumber', label: 'Bank Account Number', mono: true, placeholder: 'Account number' },
                        { key: 'pfAccount', label: 'PF Account', type: 'checkbox' },
                        { key: 'universalAccountNo', label: 'Universal Account No', mono: true, placeholder: '12-digit UAN' },
                        { key: 'bloodGroup', label: 'Blood Group', placeholder: 'e.g. B+' },
                        { key: 'dateOfFormFilling', label: 'Date of Form Filling', type: 'date' },
                        { key: 'panNo', label: 'Pan Number', mono: true, placeholder: 'ABCDE1234F' },
                        { key: 'identificationNo', label: 'Aadhar Number', mono: true, placeholder: 'XXXX-XXXX-XXXX' },
                        { key: 'kmHomeWork', label: 'Home-Work Distance', type: 'number', suffix: ' Km', placeholder: '0' },
                      ],
                    },
                    {
                      title: 'Identification ID',
                      icon: IdCard,
                      fields: [
                        { key: 'identificationId', label: 'Identification No', mono: true, placeholder: 'ID number' },
                      ],
                    },
                    {
                      title: 'Passport ID',
                      icon: ShieldCheck,
                      fields: [
                        { key: 'passportNo', label: 'Passport No', mono: true, placeholder: 'Passport number' },
                      ],
                    },
                    {
                      title: 'Citizenship',
                      icon: ShieldCheck,
                      fields: [
                        { key: 'nationality', label: 'Nationality (Country)', placeholder: 'India' },
                        { key: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'] },
                        { key: 'dateOfBirth', label: 'Date of Birth', type: 'date' },
                        { key: 'placeOfBirth', label: 'Place of Birth', placeholder: 'City / Town' },
                        { key: 'countryOfBirth', label: 'Country of Birth', placeholder: 'India' },
                      ],
                    },
                    {
                      title: 'Marital Status',
                      icon: User,
                      fields: [
                        { key: 'maritalStatus', label: 'Marital Status', type: 'select', options: ['Single', 'Married', 'Cohabitant', 'Widower', 'Divorced'] },
                      ],
                    },
                    {
                      title: 'Dependant',
                      icon: User,
                      fields: [
                        { key: 'childrenCount', label: 'Number of Children', type: 'number', placeholder: '0' },
                      ],
                    },
                    {
                      title: 'Emergency',
                      icon: User,
                      fields: [
                        { key: 'emergencyName', label: 'Emergency Contact', placeholder: 'Contact person name' },
                        { key: 'emergencyPhone', label: 'Emergency Phone', mono: true, placeholder: '+91 98765 43210' },
                      ],
                    },
                    {
                      title: 'Work Permit',
                      icon: ShieldCheck,
                      fields: [
                        { key: 'visaNo', label: 'Visa No', mono: true, placeholder: 'Visa number' },
                        { key: 'workPermitNo', label: 'Work Permit No', mono: true, placeholder: 'Work permit number' },
                        { key: 'visaExpireDate', label: 'Visa Expire Date', type: 'date' },
                      ],
                    },
                    {
                      title: 'Education',
                      icon: GraduationCap,
                      fields: [
                        { key: 'certificateLevel', label: 'Certificate Level', type: 'select', options: ['Graduate', 'Bachelor', 'Master', 'Doctor', 'Other'] },
                        { key: 'studyField', label: 'Field of Study', placeholder: 'e.g. B Tech - IT' },
                        { key: 'studySchool', label: 'School', placeholder: 'University / College name' },
                      ],
                    },
                  ].map((section) => {
                    const SectionIcon = section.icon;
                    return (
                      <div key={section.title} className="space-y-3">
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 pb-1.5 border-b border-slate-100">
                          <SectionIcon size={15} className="text-orange-600" />
                          <span>{section.title}</span>
                        </h3>

                        <div className="space-y-2.5 pt-0.5">
                          {section.fields.map((field) => (
                            <div key={field.key} className="grid grid-cols-3 items-center gap-2">
                              <span className="font-bold text-slate-700">{field.label}</span>
                              <div className="col-span-2">
                                {isEditing ? (
                                  field.type === 'checkbox' ? (
                                    <label className="inline-flex items-center gap-2 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(editForm[field.key])}
                                        onChange={(e) => handleInputChange(field.key, e.target.checked)}
                                        className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                                      />
                                      <span className="text-xs font-medium text-slate-700">
                                        {editForm[field.key] ? 'Active' : 'Inactive'}
                                      </span>
                                    </label>
                                  ) : field.type === 'select' ? (
                                    <select
                                      value={editForm[field.key] || ''}
                                      onChange={(e) => handleInputChange(field.key, e.target.value)}
                                      className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-orange-500"
                                    >
                                      <option value="">Select...</option>
                                      {field.options.map((opt) => (
                                        <option key={opt} value={opt}>{opt}</option>
                                      ))}
                                    </select>
                                  ) : (
                                    <input
                                      type={field.type || 'text'}
                                      value={editForm[field.key] ?? ''}
                                      onChange={(e) => handleInputChange(field.key, e.target.value)}
                                      placeholder={field.placeholder || ''}
                                      className={`w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-orange-500 ${
                                        field.mono ? 'font-mono' : ''
                                      }`}
                                    />
                                  )
                                ) : field.type === 'checkbox' ? (
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                                      profile[field.key]
                                        ? 'bg-orange-50 text-orange-700 border-orange-200'
                                        : 'bg-slate-100 text-slate-600 border-slate-200'
                                    }`}
                                  >
                                    {profile[field.key] ? 'Yes' : 'No'}
                                  </span>
                                ) : (
                                  <span
                                    className={`text-slate-800 ${
                                      field.mono ? 'font-mono font-semibold' : 'font-medium'
                                    }`}
                                  >
                                    {profile[field.key] !== undefined && profile[field.key] !== ''
                                      ? `${profile[field.key]}${field.suffix || ''}`
                                      : '—'}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 5: HR SETTINGS                                             */}
            {/* ============================================================== */}
            {activeTab === 'hr' && (
              <div className="space-y-5 animate-in fade-in duration-150 text-xs py-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">Contract &amp; Status</h3>
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-3 items-center">
                        <span className="font-bold text-slate-700">Employee Type</span>
                        <span className="col-span-2 text-slate-800 font-medium">{profile.employeeType}</span>
                      </div>
                      <div className="grid grid-cols-3 items-center">
                        <span className="font-bold text-slate-700">Badge ID</span>
                        <span className="col-span-2 font-mono font-bold text-slate-900">{profile.badgeId}</span>
                      </div>
                      <div className="grid grid-cols-3 items-center">
                        <span className="font-bold text-slate-700">PIN Code</span>
                        <span className="col-span-2 font-mono text-slate-500">{profile.pinCode}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">Position Details</h3>
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-3 items-center">
                        <span className="font-bold text-slate-700">Job Position</span>
                        <span className="col-span-2 text-slate-800 font-medium">{profile.jobPosition}</span>
                      </div>
                      <div className="grid grid-cols-3 items-center">
                        <span className="font-bold text-slate-700">Notice Period</span>
                        <span className="col-span-2 text-slate-800 font-medium">{profile.noticePeriod}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 6: CHECKLIST (Employee Onboarding & Operational Compliance)*/}
            {/* ============================================================== */}
            {activeTab === 'checklist' && (
              <div className="space-y-5 animate-in fade-in duration-150 text-xs py-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Onboarding &amp; Verification Checklist
                    </h3>
                    <p className="text-slate-500 text-[11px]">
                      Required corporate governance, KYC documentation, and compliance steps
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200">
                    {checklistItems.filter((i) => i.completed).length} of {checklistItems.length} Verified
                  </span>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200/90 rounded-2xl bg-white overflow-hidden shadow-2xs">
                  {checklistItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                          item.completed
                            ? 'bg-orange-600 border-orange-600 text-white'
                            : 'bg-white border-slate-300 text-transparent'
                        }`}>
                          <Check size={13} strokeWidth={3} />
                        </div>
                        <span className={`text-xs font-semibold ${item.completed ? 'text-slate-900' : 'text-slate-500'}`}>
                          {item.label}
                        </span>
                      </div>

                      {item.completed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200 shrink-0">
                          <CheckCircle2 size={12} />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveTab('documents')}
                          className="text-[11px] font-bold text-orange-600 hover:text-orange-800 hover:underline cursor-pointer shrink-0"
                        >
                          Complete in Documents &rarr;
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modal Preview for Documents */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#F8FAFC] text-slate-900 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">{previewDoc.title}</h3>
                <p className="text-[11px] text-slate-600">{previewDoc.fileName} • {previewDoc.fileSize}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.dataUrl}
                  download={previewDoc.fileName}
                  className="px-3 py-1.5 rounded-lg bg-[#F8D4B5] hover:bg-[#F8FAFC] text-xs font-bold text-slate-900 border border-[#E2E8F0] transition-colors"
                >
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 flex items-center justify-center bg-slate-50 min-h-[300px]">
              {previewDoc.mimetype?.includes('image') || previewDoc.dataUrl?.startsWith('data:image') ? (
                <img
                  src={previewDoc.dataUrl}
                  alt={previewDoc.fileName}
                  className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-md border border-slate-200"
                />
              ) : (
                <iframe
                  src={previewDoc.dataUrl}
                  title={previewDoc.fileName}
                  className="w-full h-[65vh] rounded-xl border border-slate-200 shadow-md bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
