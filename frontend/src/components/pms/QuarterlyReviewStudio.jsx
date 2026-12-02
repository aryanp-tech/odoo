// src/components/pms/QuarterlyReviewStudio.jsx
// Enterprise Quarterly Performance Review (PMS) Full-Page Studio
// Features Odoo-standard line-item popups (Create Activity / Accomplishment / Disappointment)
// with Save & Close, Save & New, and Discard actions. Crisp black typography with soft pastel accents.

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  X,
  Plus,
  Trash2,
  Save,
  Send,
  UserCheck,
  CheckCircle2,
  RefreshCw,
  Award,
  Edit2,
  Clock,
  Target,
  AlertCircle,
  Star,
  User,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { callOdooKw } from '../../services/api/apiSlice';
import { getAllEmployees } from '../../services/employeeService';
import { getStoredSession } from '../../services/authService';

const COMPETENCIES = [
  {
    key: 'reliability',
    managerKey: 'reliability_manager',
    name: 'Reliability and Consistency of Performance',
    desc: 'Dependability. Completes work in a timely manner without any follow-up.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'performance',
    managerKey: 'performance_manager',
    name: 'Performance Under Pressure',
    desc: 'Maintains consistency and quality of work under time pressure and large volumes.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'job_knowledge',
    managerKey: 'job_knowledge_manager',
    name: 'Job Knowledge',
    desc: 'Demonstrates software engineering skills, methodology, and keeps current with tech stack.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'adaptability',
    managerKey: 'adaptability_manager',
    name: 'Adaptability / Flexibility in Responding to Change',
    desc: 'Adapts behavior to accommodate shifting priorities, technology, and team dynamics.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'quality_work',
    managerKey: 'quality_work_manager',
    name: 'Quality of Work',
    desc: 'Overall assessment of completeness, robust architecture, and freedom from errors.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'quantity_work',
    managerKey: 'quantity_work_manager',
    name: 'Quantity of Work',
    desc: 'Volume of work delivered, sprint velocity, timeliness, and adherence to deadlines.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'responsive',
    managerKey: 'responsive_manager',
    name: 'Responsive to Clients / Stakeholders',
    desc: 'Clients and internal stakeholders receive updates, deliverables, and fixes promptly.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'communication',
    managerKey: 'communication_manager',
    name: 'Communication Skills',
    desc: 'Demonstrates clear, professional written and verbal communication.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'confidentiality',
    managerKey: 'confidentiality_manager',
    name: 'Confidentiality and Security Sensitivity',
    desc: 'Protects proprietary code, client IP, credentials, and confidential company data.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
  {
    key: 'attendance',
    managerKey: 'attendance_manager',
    name: 'Attendance and Punctuality',
    desc: 'Maintains workplace discipline, regular work hours, and timely timesheet submissions.',
    numBg: 'bg-slate-100',
    rowBg: 'bg-white hover:bg-slate-50',
    border: 'border-slate-200',
    badgeBg: 'bg-slate-100',
  },
];

export default function QuarterlyReviewStudio({
  reviewId,
  isOpen = true,
  inline = false,
  onClose,
  onBack,
  onCloseForm,
  currentUser: currentUserProp,
  onSuccess,
}) {
  const currentUser = currentUserProp || getStoredSession() || {};
  const [activeTab, setActiveTab] = useState('ikra'); // 'ikra' | 'accomplishments' | 'disappointments' | 'feedback'
  const [review, setReview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Line item states
  const [ikras, setIkras] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [disappointsList, setDisappointsList] = useState([]);
  const [availableProjects, setAvailableProjects] = useState([]);

  // Popups for adding / editing line items (Matching user screenshot)
  const [ikraModal, setIkraModal] = useState(null); // { editIndex: null | number, name: '' }
  const [projectModal, setProjectModal] = useState(null); // { editIndex: null | number, project_id: '', accomplishment: '', action: '', support: '', self_rating: 8 }
  const [disappointModal, setDisappointModal] = useState(null); // { editIndex: null | number, disappointment: '', action: '', self_rating: -2 }

  // Form ratings & comments
  const [ratings, setRatings] = useState({
    reliability: '5',
    reliability_manager: '5',
    performance: '5',
    performance_manager: '5',
    job_knowledge: '5',
    job_knowledge_manager: '5',
    adaptability: '5',
    adaptability_manager: '5',
    quality_work: '5',
    quality_work_manager: '5',
    quantity_work: '5',
    quantity_work_manager: '5',
    responsive: '5',
    responsive_manager: '5',
    communication: '5',
    communication_manager: '5',
    confidentiality: '5',
    confidentiality_manager: '5',
    attendance: '5',
    attendance_manager: '5',
    overal_comments: '',
    manager_overal_comments: '',
    activity_comment: '',
  });

  // Load Review details and related sub-records from live Odoo backend
  const loadReviewData = async () => {
    if (!reviewId) return;
    setIsLoading(true);
    try {
      // 1. Fetch Quarterly Review record
      const reviewRes = await callOdooKw('quarterly.review', 'search_read', [[['id', '=', reviewId]]], {
        fields: [
          'id',
          'name',
          'designation',
          'employee_no',
          'department',
          'location',
          'quarter_name',
          'quarter_start_date',
          'quarter_end_date',
          'state',
          'create_quarter_date',
          'mail_send_date',
          'submit_date',
          'complete_date',
          'manager_id',
          'activity_id',
          'project_id',
          'disappoint_id',
          'activity_comment',
          'reliability',
          'reliability_manager',
          'performance',
          'performance_manager',
          'job_knowledge',
          'job_knowledge_manager',
          'adaptability',
          'adaptability_manager',
          'quality_work',
          'quality_work_manager',
          'quantity_work',
          'quantity_work_manager',
          'responsive',
          'responsive_manager',
          'communication',
          'communication_manager',
          'confidentiality',
          'confidentiality_manager',
          'attendance',
          'attendance_manager',
          'overal_comments',
          'manager_overal_comments',
          'final_rating',
          'total_manager_rating',
        ],
      });

      if (Array.isArray(reviewRes) && reviewRes.length > 0) {
        const rec = reviewRes[0];
        setReview(rec);
        setRatings({
          reliability: rec.reliability || '5',
          reliability_manager: rec.reliability_manager || '5',
          performance: rec.performance || '5',
          performance_manager: rec.performance_manager || '5',
          job_knowledge: rec.job_knowledge || '5',
          job_knowledge_manager: rec.job_knowledge_manager || '5',
          adaptability: rec.adaptability || '5',
          adaptability_manager: rec.adaptability_manager || '5',
          quality_work: rec.quality_work || '5',
          quality_work_manager: rec.quality_work_manager || '5',
          quantity_work: rec.quantity_work || '5',
          quantity_work_manager: rec.quantity_work_manager || '5',
          responsive: rec.responsive || '5',
          responsive_manager: rec.responsive_manager || '5',
          communication: rec.communication || '5',
          communication_manager: rec.communication_manager || '5',
          confidentiality: rec.confidentiality || '5',
          confidentiality_manager: rec.confidentiality_manager || '5',
          attendance: rec.attendance || '5',
          attendance_manager: rec.attendance_manager || '5',
          overal_comments: rec.overal_comments || '',
          manager_overal_comments: rec.manager_overal_comments || '',
          activity_comment: rec.activity_comment || '',
        });
        const revEmpId = Array.isArray(rec.name) ? rec.name[0] : rec.name;
        try {
          const empRows = await callOdooKw('hr.employee', 'search_read', [[]], {
            fields: ['id', 'parent_id', 'work_email', 'user_id'],
          });
          if (Array.isArray(empRows)) {
            const revRow = revEmpId && empRows.find((e) => Number(e.id) === Number(revEmpId));
            if (revRow?.parent_id) rec._odooParent = revRow.parent_id;
            const selfRow =
              (currentUser?.email &&
                empRows.find((e) => (e.work_email || '').toLowerCase() === currentUser.email.toLowerCase())) ||
              (currentUser?.id &&
                empRows.find((e) => Array.isArray(e.user_id) && Number(e.user_id[0]) === Number(currentUser.id)));
            if (selfRow?.id) rec._effectiveUserEmpId = selfRow.id;
            setReview({ ...rec });
          }
        } catch {
          // ignore
        }
      }

      // 2. Fetch Projects for dropdown
      const availProjRes = await callOdooKw('project.project', 'search_read', [[]], {
        fields: ['id', 'name'],
        order: 'name asc',
      });
      if (Array.isArray(availProjRes)) {
        setAvailableProjects(availProjRes);
      }

      // 3. Fetch IKRAs (activity.review)
      const actsRes = await callOdooKw('activity.review', 'search_read', [[['quarter_id', '=', reviewId]]], {
        fields: ['id', 'name', 'quarter_id'],
        order: 'id asc',
      });
      if (Array.isArray(actsRes)) {
        setIkras(actsRes.map((a) => ({ id: a.id, name: a.name || '' })));
      }

      // 4. Fetch Accomplishments (project.review)
      const projsRes = await callOdooKw('project.review', 'search_read', [[['quarter_id', '=', reviewId]]], {
        fields: [
          'id',
          'project_id',
          'accomplishment',
          'action',
          'support',
          'self_rating',
          'manager_rating',
          'manager_comment',
          'state',
        ],
        order: 'id asc',
      });
      if (Array.isArray(projsRes)) {
        const defaultProjId = availProjRes?.[0]?.id || '';
        setProjectsList(
          projsRes.map((p) => ({
            id: p.id,
            project_id: Array.isArray(p.project_id) ? p.project_id[0] : p.project_id || defaultProjId,
            projectName: Array.isArray(p.project_id) ? p.project_id[1] : 'Project',
            accomplishment: p.accomplishment || '',
            action: p.action || '',
            support: p.support || '',
            self_rating: p.self_rating || 8,
            manager_rating: p.manager_rating || p.self_rating || 8,
            manager_comment: p.manager_comment || '',
          }))
        );
      }

      // 5. Fetch Disappointments (disapoint.review)
      const disRes = await callOdooKw('disapoint.review', 'search_read', [[['quarter_id', '=', reviewId]]], {
        fields: [
          'id',
          'disappointment',
          'action',
          'self_rating',
          'manager_rating',
          'manager_comment',
          'state',
        ],
        order: 'id asc',
      });
      if (Array.isArray(disRes)) {
        setDisappointsList(
          disRes.map((d) => ({
            id: d.id,
            disappointment: d.disappointment || '',
            action: d.action || '',
            self_rating: d.self_rating || -2,
            manager_rating: d.manager_rating || d.self_rating || -2,
            manager_comment: d.manager_comment || '',
          }))
        );
      }
    } catch (err) {
      console.error('Failed to load review details:', err);
      toast.error('Failed to load review from Odoo');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && reviewId) {
      loadReviewData();
    }
  }, [isOpen, reviewId]);

  if (!isOpen) return null;

  const currentState = review?.state || 'draft';
  const userEmpId = review?._effectiveUserEmpId || currentUser?.employee_id || currentUser?.id;
  const isHR = ['super_admin', 'super_hr', 'hr_admin', 'hr_manager', 'hr_officer'].includes(currentUser?.role);
  const revieweeId = Array.isArray(review?.name) ? review.name[0] : review?.name;
  const isEmployee = Boolean(review?.name && (revieweeId === userEmpId || Number(revieweeId) === Number(userEmpId)));

  const allEmployees = getAllEmployees();
  const revieweeEmp = allEmployees.find(
    (e) =>
      (revieweeId && (String(e.employee_id) === String(revieweeId) || String(e.id) === String(revieweeId))) ||
      (Array.isArray(review?.name) && review.name[1] && e.name?.toLowerCase() === review.name[1].toLowerCase())
  );
  const revieweeRole = revieweeEmp?.role || (isEmployee ? currentUser?.role : 'employee');
  const isRevieweeDirectToHr = ['team_lead', 'project_manager'].includes(revieweeRole);
  const odooParentId = Array.isArray(review?._odooParent) ? review._odooParent[0] : null;
  const odooParentName = Array.isArray(review?._odooParent) ? review._odooParent[1] : '';
  const isAssignedManager =
    (odooParentId && Number(odooParentId) === Number(userEmpId)) ||
    (odooParentName && currentUser?.name && odooParentName.toLowerCase() === currentUser.name.toLowerCase()) ||
    (Array.isArray(review?.manager_id) &&
      review.manager_id.some((m) => (Array.isArray(m) ? Number(m[0]) === Number(userEmpId) : Number(m) === Number(userEmpId)))) ||
    (revieweeEmp?.managerId && Number(revieweeEmp.managerId) === Number(userEmpId)) ||
    Boolean(
      revieweeEmp?.manager &&
        currentUser?.name &&
        revieweeEmp.manager.toLowerCase() === currentUser.name.toLowerCase()
    );

  const isManager =
    isHR ||
    (!isEmployee &&
      !isRevieweeDirectToHr &&
      (['cto', 'super_admin', 'manager'].includes(currentUser?.role) ||
        isAssignedManager ||
        (['project_manager', 'team_lead'].includes(currentUser?.role) && currentState === 'submit')));

  // Employee can only edit when review is in draft or sent state (before submitting)
  const isEmployeeEditable = isEmployee && (currentState === 'draft' || currentState === 'sent');
  // Manager can enter manager ratings / comments when review is submitted to them
  const isManagerEditable = (isManager || isHR) && currentState === 'submit';
  const isEditable = isEmployeeEditable || (isHR && currentState === 'draft');

  // Save all items to Odoo ORM
  const saveAllData = async () => {
    setIsSaving(true);
    try {
      // 1. Save Quarterly Review record (ratings & comments)
      const reviewPayload =
        isManagerEditable && !isEditable
          ? {
              reliability_manager: ratings.reliability_manager || '5',
              performance_manager: ratings.performance_manager || '5',
              job_knowledge_manager: ratings.job_knowledge_manager || '5',
              adaptability_manager: ratings.adaptability_manager || '5',
              quality_work_manager: ratings.quality_work_manager || '5',
              quantity_work_manager: ratings.quantity_work_manager || '5',
              responsive_manager: ratings.responsive_manager || '5',
              communication_manager: ratings.communication_manager || '5',
              confidentiality_manager: ratings.confidentiality_manager || '5',
              attendance_manager: ratings.attendance_manager || '5',
              manager_overal_comments: ratings.manager_overal_comments || '',
              activity_comment: ratings.activity_comment || '',
            }
          : {
              reliability: ratings.reliability || '5',
              performance: ratings.performance || '5',
              job_knowledge: ratings.job_knowledge || '5',
              adaptability: ratings.adaptability || '5',
              quality_work: ratings.quality_work || '5',
              quantity_work: ratings.quantity_work || '5',
              responsive: ratings.responsive || '5',
              communication: ratings.communication || '5',
              confidentiality: ratings.confidentiality || '5',
              attendance: ratings.attendance || '5',
              overal_comments: ratings.overal_comments || '',
            };
      await callOdooKw('quarterly.review', 'write', [[reviewId], reviewPayload]);

      // 2. Save IKRAs (employee / HR draft only)
      if (isEditable) {
        for (const item of ikras) {
          if (!item.name || !item.name.trim()) continue;
          if (item.id) {
            await callOdooKw('activity.review', 'write', [[item.id], { name: item.name.trim() }]);
          } else {
            await callOdooKw('activity.review', 'create', [
              { name: item.name.trim(), quarter_id: reviewId },
            ]);
          }
        }
      }

      // 3. Save Accomplishments
      for (const item of projectsList) {
        if (!item.accomplishment || !item.accomplishment.trim()) continue;
        if (isManagerEditable && !isEditable) {
          if (item.id) {
            await callOdooKw('project.review', 'write', [
              [item.id],
              {
                manager_comment: (item.manager_comment || '').trim() || false,
                manager_rating: Number(item.manager_rating) || Number(item.self_rating) || 8,
              },
            ]);
          }
          continue;
        }
        const vals = {
          project_id: Number(item.project_id) || (availableProjects[0]?.id || false),
          accomplishment: item.accomplishment.trim(),
          action: (item.action || '').trim() || 'Executed engineering deliverables',
          support: (item.support || '').trim() || 'Internal engineering team support',
          self_rating: Number(item.self_rating) || 8,
          quarter_id: reviewId,
          ...(isManager
            ? {
                manager_comment: (item.manager_comment || '').trim() || false,
                manager_rating: Number(item.manager_rating) || Number(item.self_rating) || 8,
              }
            : {}),
        };
        if (item.id) {
          await callOdooKw('project.review', 'write', [[item.id], vals]);
        } else {
          await callOdooKw('project.review', 'create', [vals]);
        }
      }

      // 4. Save Disappointments
      for (const item of disappointsList) {
        if (!item.disappointment || !item.disappointment.trim()) continue;
        if (isManagerEditable && !isEditable) {
          if (item.id) {
            await callOdooKw('disapoint.review', 'write', [
              [item.id],
              {
                manager_comment: (item.manager_comment || '').trim() || false,
                manager_rating: Number(item.manager_rating) || Number(item.self_rating) || -2,
              },
            ]);
          }
          continue;
        }
        const vals = {
          disappointment: item.disappointment.trim(),
          action: (item.action || '').trim() || 'Preventive validation and testing',
          self_rating: Number(item.self_rating) || -2,
          quarter_id: reviewId,
          ...(isManager
            ? {
                manager_comment: (item.manager_comment || '').trim() || false,
                manager_rating: Number(item.manager_rating) || Number(item.self_rating) || -2,
              }
            : {}),
        };
        if (item.id) {
          await callOdooKw('disapoint.review', 'write', [[item.id], vals]);
        } else {
          await callOdooKw('disapoint.review', 'create', [vals]);
        }
      }

      toast.success('Appraisal saved successfully');
      await loadReviewData();
      return true;
    } catch (err) {
      console.error('Error saving review data:', err);
      toast.error(err?.data?.arguments?.[0] || err?.data?.message || 'Failed to save review data in Odoo');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Submit button (Simply "Submit", not "Submit to TL")
  const handleSubmit = async () => {
    const validIkras = ikras.filter((i) => i.name && i.name.trim().length > 0);
    if (validIkras.length < 4) {
      toast.error(`Minimum 4 IKRAs required before submit (currently filled: ${validIkras.length})`);
      setActiveTab('ikra');
      return;
    }

    const validProjects = projectsList.filter(
      (p) => p.accomplishment && p.accomplishment.trim().length > 0
    );
    if (validProjects.length < 2) {
      toast.error(
        `Minimum 2 Major Project Accomplishments required before submit (currently filled: ${validProjects.length})`
      );
      setActiveTab('accomplishments');
      return;
    }

    const validDisappoints = disappointsList.filter(
      (d) => d.disappointment && d.disappointment.trim().length > 0
    );
    if (validDisappoints.length < 1) {
      toast.error('Minimum 1 Disappointment required before submit');
      setActiveTab('disappointments');
      return;
    }

    const saved = await saveAllData();
    if (!saved) return;

    try {
      await callOdooKw('quarterly.review', 'submit_form', [[reviewId]]);
      if (isRevieweeDirectToHr) {
        try {
          await callOdooKw('quarterly.review', 'set_manager_submit', [[reviewId]]);
        } catch {
          await callOdooKw('quarterly.review', 'write', [[reviewId], { state: 'submit_manager' }]);
        }
        toast.success('Form submitted successfully! Sent directly for HR Review.');
      } else {
        toast.success('Form submitted successfully! Sent for Manager Review.');
      }
      if (onSuccess) await onSuccess();
      if (onCloseForm) onCloseForm();
      if (onClose) onClose();
    } catch (err) {
      console.error(err);
      toast.error(err?.data?.message || 'Failed to submit review');
    }
  };

  const handleSubmitByManager = async () => {
    const missingProjComment = projectsList.some(
      (p) => p.accomplishment && !(p.manager_comment || '').trim()
    );
    if (missingProjComment) {
      toast.error('Please add a Manager Comment on each Major Accomplishment before submitting.');
      setActiveTab('accomplishments');
      return;
    }

    const missingDisappointComment = disappointsList.some(
      (d) => d.disappointment && !(d.manager_comment || '').trim()
    );
    if (missingDisappointComment) {
      toast.error('Please add a Manager Comment on each Disappointment before submitting.');
      setActiveTab('disappointments');
      return;
    }

    const saved = await saveAllData();
    if (!saved) return;

    try {
      await callOdooKw('quarterly.review', 'set_manager_submit', [[reviewId]]);
      toast.success('Manager review submitted successfully! Sent for HR Review.');
      if (onSuccess) await onSuccess();
      if (onCloseForm) onCloseForm();
      if (onClose) onClose();
    } catch (err) {
      console.error(err);
      toast.error(
        err?.data?.arguments?.[0] ||
          err?.data?.message ||
          err?.message ||
          'Failed to submit manager review'
      );
    }
  };

  const handleSetDone = async () => {
    try {
      await callOdooKw('quarterly.review', 'set_done', [[reviewId]]);
      toast.success('HR review completed! Review is marked as Done.');
      loadReviewData();
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(err);
      toast.error('Failed to mark review as done');
    }
  };

  const handleSetDraft = async () => {
    try {
      await callOdooKw('quarterly.review', 'set_draft', [[reviewId]]);
      toast('Review returned to Draft state', { icon: '🔄' });
      loadReviewData();
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(err);
      toast.error('Failed to set draft');
    }
  };

  // -------------------------------------------------------------------------
  // Line Item Handlers (Save & Close, Save & New, Discard)
  // -------------------------------------------------------------------------
  const handleSaveIkra = (shouldClose) => {
    if (!ikraModal || !ikraModal.name.trim()) {
      toast.error('Please enter the Individual Key Result Area');
      return;
    }
    const trimmed = ikraModal.name.trim();
    if (ikraModal.editIndex !== null && ikraModal.editIndex !== undefined) {
      const updated = [...ikras];
      updated[ikraModal.editIndex].name = trimmed;
      setIkras(updated);
    } else {
      setIkras([...ikras, { id: null, name: trimmed }]);
    }

    if (shouldClose) {
      setIkraModal(null);
    } else {
      setIkraModal({ editIndex: null, name: '' });
      toast.success('IKRA added. Ready for next line.');
    }
  };

  const handleSaveProject = (shouldClose) => {
    if (!projectModal || !projectModal.accomplishment.trim()) {
      toast.error('Please enter the major accomplishment');
      return;
    }
    const defaultProjId = availableProjects[0]?.id || false;
    const projId = projectModal.project_id || defaultProjId;
    const projName = availableProjects.find((p) => p.id === Number(projId))?.name || 'Project';

    const newItem = {
      id: projectModal.id || null,
      project_id: projId,
      projectName: projName,
      accomplishment: projectModal.accomplishment.trim(),
      action: projectModal.action.trim(),
      support: projectModal.support.trim(),
      self_rating: Number(projectModal.self_rating) || 8,
    };

    if (projectModal.editIndex !== null && projectModal.editIndex !== undefined) {
      const updated = [...projectsList];
      updated[projectModal.editIndex] = newItem;
      setProjectsList(updated);
    } else {
      setProjectsList([...projectsList, newItem]);
    }

    if (shouldClose) {
      setProjectModal(null);
    } else {
      setProjectModal({
        editIndex: null,
        project_id: defaultProjId,
        accomplishment: '',
        action: '',
        support: '',
        self_rating: 8,
      });
      toast.success('Accomplishment added. Ready for next line.');
    }
  };

  const handleSaveDisappoint = (shouldClose) => {
    if (!disappointModal || !disappointModal.disappointment.trim()) {
      toast.error('Please enter the disappointment / challenge');
      return;
    }
    const newItem = {
      id: disappointModal.id || null,
      disappointment: disappointModal.disappointment.trim(),
      action: disappointModal.action.trim(),
      self_rating: Number(disappointModal.self_rating) || -2,
    };

    if (disappointModal.editIndex !== null && disappointModal.editIndex !== undefined) {
      const updated = [...disappointsList];
      updated[disappointModal.editIndex] = newItem;
      setDisappointsList(updated);
    } else {
      setDisappointsList([...disappointsList, newItem]);
    }

    if (shouldClose) {
      setDisappointModal(null);
    } else {
      setDisappointModal({
        editIndex: null,
        disappointment: '',
        action: '',
        self_rating: -2,
      });
      toast.success('Disappointment added. Ready for next line.');
    }
  };

  const empName = Array.isArray(review?.name) ? review.name[1] : review?.name || 'Aryan Patel';
  const deptName = Array.isArray(review?.department)
    ? review.department[1]
    : 'React.js Development';

  const getReviewStageLabel = (state) => {
    if (state === 'submit') return 'Under Manager Review';
    if (state === 'submit_manager') return 'Under HR Review';
    if (state === 'done') return 'Review Completed';
    return 'Draft In Progress';
  };

  const steps = [
    { key: 'draft', label: 'Draft' },
    { key: 'submit', label: 'Manager Review' },
    { key: 'submit_manager', label: 'HR Review' },
    { key: 'done', label: 'Done' },
  ];

  // Studio Content
  const studioContent = (
    <div
      className={`bg-white rounded-3xl border border-slate-200/90 shadow-xs w-full flex flex-col overflow-hidden text-slate-900 font-sans ${
        inline ? '' : 'h-[88vh] max-h-[88vh] shadow-2xl'
      }`}
    >
      {/* TOP ACTION HEADER */}
      <div className="bg-[#FDF1E6] border-b border-[#F5D5B8] px-6 py-4 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          {(onBack || onCloseForm) && (
            <button
              type="button"
              onClick={onBack || onCloseForm}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 font-bold flex items-center gap-1.5 transition-colors cursor-pointer text-xs shadow-2xs"
              title="Return to overview"
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-white text-slate-900 border border-slate-200 flex items-center justify-center font-bold shadow-xs">
              <Award size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Quarterly Review</span>
                <span className="text-slate-400 font-normal">/</span>
                <span className="text-slate-900 bg-white/90 px-3 py-1 rounded-xl border border-slate-200 text-xs font-black shadow-2xs">
                  {empName}
                </span>
              </h2>
            </div>
          </div>
        </div>

        {/* Lifecycle Stepper (Odoo Style with Clean Slate/Dark Contrast) */}
        <div className="flex items-center gap-1.5 border border-slate-200 rounded-2xl p-1 bg-white text-xs font-semibold shadow-2xs flex-wrap">
          {steps.map((st) => {
            const isCurrent =
              st.key === currentState ||
              (st.key === 'draft' && currentState === 'sent');
            return (
              <div
                key={st.key}
                className={`px-3 py-1.5 rounded-xl transition-all border ${
                  isCurrent
                    ? 'bg-slate-900 text-white border-slate-900 font-black shadow-xs ring-2 ring-slate-900/10'
                    : 'bg-white text-slate-600 border-transparent font-medium hover:text-slate-900'
                }`}
              >
                {st.label}
              </div>
            );
          })}
        </div>

        {/* Top Actions: Notice employee Submit is removed from header and is solely at the bottom of the form */}
        <div className="flex items-center gap-2">
          {/* 1. MANAGER SUBMIT: Visible in 'submit' stage to manager / HR */}
          {currentState === 'submit' && (isManager || isHR) && (
            <button
              type="button"
              onClick={handleSubmitByManager}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <UserCheck size={14} />
              <span>Submit Manager Review</span>
            </button>
          )}

          {/* 2. HR FINAL SIGN-OFF: Visible in 'submit_manager' (or HR override) to mark as Done */}
          {(currentState === 'submit_manager' || (currentState === 'submit' && isHR)) && isHR && (
            <button
              type="button"
              onClick={handleSetDone}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 size={14} />
              <span>Mark Done</span>
            </button>
          )}

          {/* Read-only stage indicators for current phase */}
          {currentState === 'submit' && !isManager && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 text-orange-900 border border-orange-200 text-xs font-bold">
              <Clock size={13} />
              <span>Under Manager Review</span>
            </span>
          )}

          {currentState === 'submit_manager' && !isHR && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 text-xs font-bold">
              <Clock size={13} />
              <span>Under HR Review</span>
            </span>
          )}

          {currentState === 'done' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 text-orange-900 border border-orange-200 text-xs font-bold">
              <CheckCircle2 size={13} />
              <span>Review Completed</span>
            </span>
          )}

          {isHR && currentState !== 'draft' && (
            <button
              type="button"
              onClick={handleSetDraft}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors cursor-pointer shadow-2xs"
            >
              Reset to Draft
            </button>
          )}

          {(isEditable || isManagerEditable) && (
            <button
              type="button"
              onClick={saveAllData}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-xs font-bold text-orange-700 transition-colors cursor-pointer shadow-2xs"
            >
              <Save size={13} />
              <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={loadReviewData}
            title="Refresh review data"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer shadow-2xs"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          </button>

          {!inline && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer ml-1 shadow-2xs"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* BODY */}
      <div className={`p-5 sm:p-7 space-y-6 ${inline ? '' : 'flex-1 overflow-y-auto'}`}>
        {isLoading ? (
          <div className="py-24 text-center">
            <div className="w-8 h-8 border-3 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-800">Loading appraisal details from Odoo...</p>
          </div>
        ) : (
          <>
            {/* METADATA SUMMARY - 4 Clean High-Contrast Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {/* Card 1: Employee Information */}
              <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-slate-900 font-bold">
                  <User size={15} />
                  <span>Employee Identity</span>
                </div>
                <div className="space-y-1.5">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Name</span>
                    <strong className="text-slate-900 text-sm block">{empName}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Designation</span>
                    <span className="text-slate-800 font-semibold">
                      {review?.designation || 'Senior Software Engineer'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Employee Code</span>
                    <span className="font-mono font-bold text-slate-900 text-[11px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {review?.employee_no || `#EMP-${String(review?.name?.[0] || '003').padStart(3, '0')}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: Quarter & Department */}
              <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-slate-900 font-bold">
                  <Award size={15} />
                  <span>Review Quarter</span>
                </div>
                <div className="space-y-1.5">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Quarter Cycle</span>
                    <strong className="text-slate-900 text-sm block">
                      {review?.quarter_name ? `${review.quarter_name}th Quarter Review` : 'Quarterly Review'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Department</span>
                    <span className="text-slate-800 font-semibold">{deptName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Location</span>
                    <span className="text-slate-800 font-semibold">{review?.location || 'Ahmedabad (WFO)'}</span>
                  </div>
                </div>
              </div>

              {/* Card 3: Cycle Timeline */}
              <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-slate-900 font-bold">
                  <Calendar size={15} />
                  <span>Appraisal Timeline</span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">Start:</span>
                    <span className="font-mono font-bold text-slate-900">{review?.quarter_start_date || '2026-10-01'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">Deadline:</span>
                    <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                      {review?.quarter_end_date || '2026-12-31'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">Created:</span>
                    <span className="text-slate-800 font-semibold">{review?.create_quarter_date || '11/20/2026'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">Dispatched:</span>
                    <span className="text-slate-800 font-semibold">{review?.mail_send_date || '11/20/2026'}</span>
                  </div>
                </div>
              </div>

              {/* Card 4: Submission & Lifecycle Progress */}
              <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-slate-900 font-bold">
                  <Clock size={15} />
                  <span>Cycle Progress</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">State:</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                      {getReviewStageLabel(currentState)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">Submitted:</span>
                    <span className="font-bold text-slate-800">{review?.submit_date || 'Pending'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">Completed:</span>
                    <span className="font-bold text-slate-800">{review?.complete_date || 'Pending'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* TABS HEADER - Matching HR Admin Tabs with Dark Active Pill */}
            <div className="flex items-center gap-2 text-xs flex-wrap p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab('ikra')}
                className={`px-4 py-2.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'ikra'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-transparent text-slate-700 hover:bg-white/80'
                }`}
              >
                <Target size={15} />
                <span>1. IKRAs ({ikras.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('accomplishments')}
                className={`px-4 py-2.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'accomplishments'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-transparent text-slate-700 hover:bg-white/80'
                }`}
              >
                <Award size={15} />
                <span>2. Major Accomplishments ({projectsList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('disappointments')}
                className={`px-4 py-2.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'disappointments'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-transparent text-slate-700 hover:bg-white/80'
                }`}
              >
                <AlertCircle size={15} />
                <span>3. Disappointments ({disappointsList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('feedback')}
                className={`px-4 py-2.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'feedback'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-transparent text-slate-700 hover:bg-white/80'
                }`}
              >
                <Star size={15} />
                <span>4. Performance Feedback (10 Criteria)</span>
              </button>
            </div>

            {/* TAB 1: IKRAs (MINIMUM 4 IKRAs) - ODOO STYLE LINE ITEMS */}
            {activeTab === 'ikra' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-700 font-medium">
                    Employee to summarize major responsibilities and expectations from the job function (<strong>Minimum 4 required</strong>).
                  </p>
                </div>

                {/* Table of IKRAs */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px] uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3 w-16">#</th>
                        <th className="px-5 py-3">Individual Key Result Area (Responsibility)</th>
                        <th className="px-4 py-3 w-24 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ikras.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-5 py-8 text-center text-slate-400 italic bg-white">
                            No Key Result Areas added yet. Click &quot;Add a line&quot; below to create.
                          </td>
                        </tr>
                      ) : (
                        ikras.map((item, idx) => (
                          <tr
                            key={idx}
                            className="bg-white hover:bg-slate-50/80 transition-colors group"
                          >
                            <td className="px-5 py-3.5 font-bold">
                              <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 inline-flex items-center justify-center text-xs font-bold shadow-2xs">
                                {idx + 1}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 font-bold text-slate-900 text-xs sm:text-sm">
                              {item.name || <span className="text-slate-400 italic font-normal">Empty IKRA</span>}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              {isEditable && (
                                <div
                                  className="inline-flex items-center gap-1.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setIkraModal({ editIndex: idx, name: item.name })}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-black border border-slate-200 cursor-pointer shadow-2xs transition-all"
                                    title="Edit IKRA"
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setIkras(ikras.filter((_, i) => i !== idx))}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-slate-600 border border-slate-200 cursor-pointer shadow-2xs transition-all"
                                    title="Delete IKRA"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>

                  {/* Odoo-style "Add a line" */}
                  {isEditable && (
                    <div className="p-3 bg-slate-50/60 border-t border-slate-200 flex items-center justify-start">
                      <button
                        type="button"
                        onClick={() => setIkraModal({ editIndex: null, name: '' })}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>Add a line</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Manager Comment on IKRAs */}
                <div className="space-y-2 p-4.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <label className="text-xs font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                    <span>Manager&apos;s Comment on IKRAs</span>
                  </label>
                  <textarea
                    rows={2}
                    value={ratings.activity_comment}
                    onChange={(e) => setRatings({ ...ratings, activity_comment: e.target.value })}
                    disabled={!isManager}
                    placeholder="Manager review comments on employee responsibilities..."
                    className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-slate-400"
                  />
                </div>
              </div>
            )}

            {/* TAB 2: MAJOR ACCOMPLISHMENTS (MINIMUM 2) - ODOO STYLE LINE ITEMS */}
            {activeTab === 'accomplishments' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-700 font-medium">
                    Employee lists major accomplishments in order of priority and evaluates the results achieved in meeting these goals (<strong>Minimum 2 required</strong>).
                  </p>
                </div>

                {/* Table matching user screenshot */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px] uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3 w-48">Project</th>
                        <th className="px-5 py-3">Accomplishment</th>
                        <th className="px-5 py-3">Major action taken by self</th>
                        <th className="px-5 py-3">Support received from Colleague/Management</th>
                        <th className="px-4 py-3 w-28 text-center">Self Rating</th>
                        <th className="px-4 py-3 w-64">Manager Review</th>
                        <th className="px-3 py-3 w-16 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {projectsList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-8 text-center text-slate-400 italic bg-white">
                            No project accomplishments added yet. Click &quot;Add a line&quot; below to create.
                          </td>
                        </tr>
                      ) : (
                        projectsList.map((item, idx) => (
                          <tr
                            key={idx}
                            className="bg-white hover:bg-slate-50/80 transition-colors group"
                          >
                            <td className="px-5 py-3.5 font-bold text-slate-900 align-top">
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs inline-block shadow-2xs">
                                {item.projectName ||
                                  availableProjects.find((p) => p.id === Number(item.project_id))?.name ||
                                  'Project'}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-slate-900 align-top font-bold text-xs sm:text-sm">
                              {item.accomplishment}
                            </td>
                            <td className="px-5 py-3.5 text-slate-700 align-top">
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium">
                                {item.action || '---'}
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-slate-700 align-top">
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium">
                                {item.support || '---'}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center align-top font-bold text-slate-900">
                              <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 font-bold inline-block shadow-2xs">
                                {item.self_rating}/10
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-top min-w-[220px]">
                              {isManagerEditable ? (
                                <div className="space-y-1.5">
                                  <textarea
                                    rows={2}
                                    value={item.manager_comment || ''}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setProjectsList((prev) =>
                                        prev.map((p, i) => (i === idx ? { ...p, manager_comment: val } : p))
                                      );
                                    }}
                                    placeholder="Required manager comment..."
                                    className="w-full p-2 bg-white border border-orange-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-orange-500"
                                  />
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                                    <span>Mgr Rating:</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={10}
                                      value={item.manager_rating ?? item.self_rating ?? 8}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setProjectsList((prev) =>
                                          prev.map((p, i) => (i === idx ? { ...p, manager_rating: val } : p))
                                        );
                                      }}
                                      className="w-16 px-2 py-0.5 bg-white border border-slate-200 rounded-md text-xs text-center font-bold"
                                    />
                                    <span className="text-slate-400">/10</span>
                                  </div>
                                </div>
                              ) : (
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                                  {item.manager_comment ? (
                                    <span>{item.manager_comment}</span>
                                  ) : (
                                    <span className="text-slate-400 italic">
                                      {currentState === 'draft' || currentState === 'sent'
                                        ? 'Awaiting submission'
                                        : currentState === 'submit'
                                        ? 'Pending manager review'
                                        : 'No manager comment'}
                                    </span>
                                  )}
                                  {item.manager_rating ? (
                                    <span className="block mt-1 font-bold text-slate-900">
                                      Rating: {item.manager_rating}/10
                                    </span>
                                  ) : null}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-3.5 text-right align-top">
                              {isEditable && (
                                <div
                                  className="inline-flex items-center gap-1.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProjectModal({
                                        editIndex: idx,
                                        id: item.id,
                                        project_id: item.project_id,
                                        accomplishment: item.accomplishment,
                                        action: item.action,
                                        support: item.support,
                                        self_rating: item.self_rating,
                                      })
                                    }
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-black border border-slate-200 cursor-pointer shadow-2xs transition-all"
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProjectsList(projectsList.filter((_, i) => i !== idx))
                                    }
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-slate-600 border border-slate-200 cursor-pointer shadow-2xs transition-all"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>

                  {/* Odoo-style "Add a line" */}
                  {isEditable && (
                    <div className="p-3 bg-slate-50/60 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() =>
                          setProjectModal({
                            editIndex: null,
                            project_id: availableProjects[0]?.id || '',
                            accomplishment: '',
                            action: '',
                            support: '',
                            self_rating: 8,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>Add a line</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: DISAPPOINTMENT(S) (MINIMUM 1) - ODOO STYLE LINE ITEMS */}
            {activeTab === 'disappointments' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-700 font-medium">
                    Employee lists disappointments or missed opportunities and corrective actions that would have led to a more positive outcome (<strong>Minimum 1 required</strong>).
                  </p>
                </div>

                {/* Table */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px] uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3">Disappointment / Missed Opportunity</th>
                        <th className="px-5 py-3">
                          Actions would have been taken to convert to Accomplishment
                        </th>
                        <th className="px-4 py-3 w-32 text-center">Self-Rating (-1 to -10)</th>
                        <th className="px-4 py-3 w-64">Manager Review</th>
                        <th className="px-3 py-3 w-16 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {disappointsList.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-8 text-center text-slate-400 italic bg-white">
                            No disappointments added. Click &quot;Add a line&quot; below to add.
                          </td>
                        </tr>
                      ) : (
                        disappointsList.map((item, idx) => (
                          <tr
                            key={idx}
                            className="bg-white hover:bg-slate-50/80 transition-colors group"
                          >
                            <td className="px-5 py-3.5 font-bold text-slate-900 align-top text-xs sm:text-sm">
                              {item.disappointment}
                            </td>
                            <td className="px-5 py-3.5 text-slate-700 align-top">
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium">
                                {item.action || '---'}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center align-top font-bold text-slate-700">
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 font-bold inline-block shadow-2xs">
                                {item.self_rating}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-top min-w-[220px]">
                              {isManagerEditable ? (
                                <div className="space-y-1.5">
                                  <textarea
                                    rows={2}
                                    value={item.manager_comment || ''}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setDisappointsList((prev) =>
                                        prev.map((d, i) => (i === idx ? { ...d, manager_comment: val } : d))
                                      );
                                    }}
                                    placeholder="Required manager comment..."
                                    className="w-full p-2 bg-white border border-orange-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-orange-500"
                                  />
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                                    <span>Mgr Rating:</span>
                                    <input
                                      type="number"
                                      min={-10}
                                      max={-1}
                                      value={item.manager_rating ?? item.self_rating ?? -2}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setDisappointsList((prev) =>
                                          prev.map((d, i) => (i === idx ? { ...d, manager_rating: val } : d))
                                        );
                                      }}
                                      className="w-16 px-2 py-0.5 bg-white border border-slate-200 rounded-md text-xs text-center font-bold"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                                  {item.manager_comment ? (
                                    <span>{item.manager_comment}</span>
                                  ) : (
                                    <span className="text-slate-400 italic">
                                      {currentState === 'draft' || currentState === 'sent'
                                        ? 'Awaiting submission'
                                        : currentState === 'submit'
                                        ? 'Pending manager review'
                                        : 'No manager comment'}
                                    </span>
                                  )}
                                  {item.manager_rating ? (
                                    <span className="block mt-1 font-bold text-slate-900">
                                      Rating: {item.manager_rating}
                                    </span>
                                  ) : null}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-3.5 text-right align-top">
                              {isEditable && (
                                <div
                                  className="inline-flex items-center gap-1.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDisappointModal({
                                        editIndex: idx,
                                        id: item.id,
                                        disappointment: item.disappointment,
                                        action: item.action,
                                        self_rating: item.self_rating,
                                      })
                                    }
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-black border border-slate-200 cursor-pointer shadow-2xs transition-all"
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDisappointsList(disappointsList.filter((_, i) => i !== idx))
                                    }
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-slate-600 border border-slate-200 cursor-pointer shadow-2xs transition-all"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>

                  {/* Odoo-style "Add a line" */}
                  {isEditable && (
                    <div className="p-3 bg-slate-50/60 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() =>
                          setDisappointModal({
                            editIndex: null,
                            disappointment: '',
                            action: '',
                            self_rating: -2,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>Add a line</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: PERFORMANCE FEEDBACK (10 CRITERIA TABLE) */}
            {activeTab === 'feedback' && (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 text-xs text-slate-800 font-medium shadow-2xs">
                  Employee and Manager rate each parameter on a 5-point scale:
                  <strong className="text-slate-900 ml-1 font-bold">
                    5: Exceeds Expectations • 4: Meets Expectations • 3: Needs Follow-up • 2: Improvements Needed • 1: Poor
                  </strong>
                </div>

                {/* Clean 10-Criteria Table */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px] uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3 w-12">#</th>
                        <th className="px-5 py-3 w-80">Evaluation Parameter</th>
                        <th className="px-5 py-3">Criteria Description</th>
                        <th className="px-5 py-3 w-48 text-center">Self-Rating (1-5)</th>
                        <th className="px-5 py-3 w-48 text-center">Manager Rating (1-5)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {COMPETENCIES.map((comp, idx) => {
                        const selfVal = ratings[comp.key] || '5';
                        const mgrVal = ratings[comp.managerKey] || '5';

                        return (
                          <tr key={comp.key} className="bg-white hover:bg-slate-50/80 transition-colors">
                            <td className="px-5 py-3.5 font-bold">
                              <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 inline-flex items-center justify-center text-xs font-bold shadow-2xs">
                                {idx + 1}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 font-bold text-slate-900">
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold inline-block shadow-2xs">
                                {comp.name}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-slate-600 text-xs font-medium leading-relaxed">{comp.desc}</td>

                            {/* Self Rating Buttons */}
                            <td className="px-5 py-3.5 text-center">
                              <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-slate-50 border border-slate-200 shadow-2xs">
                                {['1', '2', '3', '4', '5'].map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    disabled={!isEditable}
                                    onClick={() => setRatings({ ...ratings, [comp.key]: num })}
                                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                      selfVal === num
                                        ? 'bg-slate-900 text-white shadow-xs scale-105'
                                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                                    }`}
                                  >
                                    {num}
                                  </button>
                                ))}
                              </div>
                            </td>

                            {/* Manager Rating Buttons */}
                            <td className="px-5 py-3.5 text-center">
                              <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-slate-50 border border-slate-200 shadow-2xs">
                                {['1', '2', '3', '4', '5'].map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    disabled={!isManager || currentState === 'done'}
                                    onClick={() =>
                                      setRatings({ ...ratings, [comp.managerKey]: num })
                                    }
                                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                      mgrVal === num
                                        ? 'bg-slate-900 text-white shadow-xs scale-105'
                                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                                    }`}
                                  >
                                    {num}
                                  </button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Overall Comments */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  <div className="space-y-2 p-4.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <label className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      <span>Employee&apos;s Overall Comment</span>
                    </label>
                    <textarea
                      rows={3}
                      value={ratings.overal_comments}
                      onChange={(e) => setRatings({ ...ratings, overal_comments: e.target.value })}
                      disabled={!isEditable}
                      placeholder="Employee performance summary..."
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-slate-400"
                    />
                  </div>

                  <div
                    className={`space-y-2 p-4.5 rounded-2xl border ${
                      isManagerEditable
                        ? 'bg-[#FDF1E6]/55 border-[#F5D5B8]'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <label className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#F28C28]" />
                      <span>Manager&apos;s Overall Comment</span>
                    </label>
                    <textarea
                      rows={3}
                      value={ratings.manager_overal_comments}
                      onChange={(e) =>
                        setRatings({ ...ratings, manager_overal_comments: e.target.value })
                      }
                      disabled={!isManager || currentState === 'done'}
                      placeholder="Manager evaluation and guidance..."
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-orange-400 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Manager Review Action Bar (Performance Feedback tab only) */}
            {activeTab === 'feedback' && isManagerEditable && currentState === 'submit' && (
              <div className="mt-8 p-5 rounded-2xl bg-[#FDF1E6] border border-[#F5D5B8] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                <div className="text-xs font-bold text-slate-900 text-center sm:text-left">
                  Review employee ratings &amp; add your <strong className="text-black">Manager&apos;s Overall Comment</strong>, then submit to forward to HR.
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={saveAllData}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-xs font-bold text-slate-900 shadow-2xs transition-colors cursor-pointer"
                  >
                    <Save size={14} className="text-[#F28C28]" />
                    <span>{isSaving ? 'Saving...' : 'Save Manager Notes'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitByManager}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <UserCheck size={14} className="text-[#F28C28]" />
                    <span>Submit Manager Review</span>
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Form Submission Bar (Only visible before submission) */}
            {isEditable && (currentState === 'draft' || currentState === 'sent') && (
              <div className="mt-8 p-5 rounded-2xl bg-orange-50/60 border border-orange-200 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                <div className="text-xs font-bold text-slate-900 text-center sm:text-left">
                  Ensure minimum <strong className="text-black">4 IKRAs</strong>, <strong className="text-black">2 Major Accomplishments</strong>, and <strong className="text-black">1 Disappointment</strong> are provided before submitting.
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={saveAllData}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-slate-900 shadow-2xs transition-colors cursor-pointer"
                  >
                    <Save size={14} />
                    <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <Send size={14} />
                    <span>Submit</span>
                  </button>
                </div>
              </div>
            )}


          </>
        )}
      </div>

      {/* ======================================================================= */}
      {/* ODOO ONE2MANY LINE ITEM POPUP MODALS (Matching user screenshot)           */}
      {/* ======================================================================= */}

      {/* 1. IKRA MODAL (Create Activity) */}
      {ikraModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-100">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col font-sans">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-b border-orange-100 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                {ikraModal.editIndex !== null && ikraModal.editIndex !== undefined
                  ? 'Edit Activity'
                  : 'Create Activity'}
              </h3>
              <button
                type="button"
                onClick={() => setIkraModal(null)}
                className="w-8 h-8 rounded-xl bg-black/5 hover:bg-black/10 text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
                <label className="text-xs font-bold text-slate-800 pt-2 sm:col-span-1">
                  Individual Key Result Areas
                </label>
                <div className="sm:col-span-3">
                  <textarea
                    rows={4}
                    value={ikraModal.name}
                    onChange={(e) => setIkraModal({ ...ikraModal, name: e.target.value })}
                    placeholder="Enter key responsibility, deliverable or core result area..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-slate-400 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-start gap-2.5">
              <button
                type="button"
                onClick={() => handleSaveIkra(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                Save &amp; Close
              </button>
              <button
                type="button"
                onClick={() => handleSaveIkra(false)}
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white border border-orange-600 text-xs font-bold shadow-2xs cursor-pointer transition-colors"
              >
                Save &amp; New
              </button>
              <button
                type="button"
                onClick={() => setIkraModal(null)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. ACCOMPLISHMENT MODAL (Create Accomplishment) */}
      {projectModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-100">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col font-sans">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-b border-orange-100 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                {projectModal.editIndex !== null && projectModal.editIndex !== undefined
                  ? 'Edit Accomplishment'
                  : 'Create Accomplishment'}
              </h3>
              <button
                type="button"
                onClick={() => setProjectModal(null)}
                className="w-8 h-8 rounded-xl bg-black/5 hover:bg-black/10 text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-3.5">
              {/* Project */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                <label className="text-xs font-bold text-slate-800 sm:col-span-1">Project</label>
                <div className="sm:col-span-3">
                  <select
                    value={projectModal.project_id}
                    onChange={(e) =>
                      setProjectModal({ ...projectModal, project_id: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-slate-400"
                  >
                    {availableProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Accomplishment */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-start">
                <label className="text-xs font-bold text-slate-800 pt-2 sm:col-span-1">Accomplishment</label>
                <div className="sm:col-span-3">
                  <textarea
                    rows={2}
                    value={projectModal.accomplishment}
                    onChange={(e) =>
                      setProjectModal({ ...projectModal, accomplishment: e.target.value })
                    }
                    placeholder="Describe deliverables and milestone accomplishments..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-slate-400"
                  />
                </div>
              </div>

              {/* Major Action */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-start">
                <label className="text-xs font-bold text-slate-800 pt-2 sm:col-span-1">
                  Major action taken by self
                </label>
                <div className="sm:col-span-3">
                  <textarea
                    rows={2}
                    value={projectModal.action}
                    onChange={(e) =>
                      setProjectModal({ ...projectModal, action: e.target.value })
                    }
                    placeholder="Specific engineering steps, architecture, and problem-solving..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-slate-400"
                  />
                </div>
              </div>

              {/* Support Received */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-start">
                <label className="text-xs font-bold text-slate-800 pt-2 sm:col-span-1">
                  Support received
                </label>
                <div className="sm:col-span-3">
                  <textarea
                    rows={2}
                    value={projectModal.support}
                    onChange={(e) =>
                      setProjectModal({ ...projectModal, support: e.target.value })
                    }
                    placeholder="Support received from team / management..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-slate-400"
                  />
                </div>
              </div>

              {/* Self Rating */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                <label className="text-xs font-bold text-slate-800 sm:col-span-1">Self Rating (1-10)</label>
                <div className="sm:col-span-3">
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={projectModal.self_rating}
                    onChange={(e) =>
                      setProjectModal({ ...projectModal, self_rating: e.target.value })
                    }
                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-start gap-2.5">
              <button
                type="button"
                onClick={() => handleSaveProject(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                Save &amp; Close
              </button>
              <button
                type="button"
                onClick={() => handleSaveProject(false)}
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white border border-orange-600 text-xs font-bold shadow-2xs cursor-pointer transition-colors"
              >
                Save &amp; New
              </button>
              <button
                type="button"
                onClick={() => setProjectModal(null)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. DISAPPOINTMENT MODAL (Create Disappointment) */}
      {disappointModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-100">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col font-sans">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-b border-orange-100 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                {disappointModal.editIndex !== null && disappointModal.editIndex !== undefined
                  ? 'Edit Disappointment'
                  : 'Create Disappointment'}
              </h3>
              <button
                type="button"
                onClick={() => setDisappointModal(null)}
                className="w-8 h-8 rounded-xl bg-black/5 hover:bg-black/10 text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-start">
                <label className="text-xs font-bold text-slate-800 pt-2 sm:col-span-1">
                  Disappointment / Missed Opportunity
                </label>
                <div className="sm:col-span-3">
                  <textarea
                    rows={3}
                    value={disappointModal.disappointment}
                    onChange={(e) =>
                      setDisappointModal({
                        ...disappointModal,
                        disappointment: e.target.value,
                      })
                    }
                    placeholder="Describe missed opportunities or unforeseen challenges..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-start">
                <label className="text-xs font-bold text-slate-800 pt-2 sm:col-span-1">
                  Actions would have been taken
                </label>
                <div className="sm:col-span-3">
                  <textarea
                    rows={3}
                    value={disappointModal.action}
                    onChange={(e) =>
                      setDisappointModal({ ...disappointModal, action: e.target.value })
                    }
                    placeholder="Actions to convert this to an accomplishment in future..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                <label className="text-xs font-bold text-slate-800 sm:col-span-1">
                  Self-Rating (-1 to -10)
                </label>
                <div className="sm:col-span-3">
                  <input
                    type="number"
                    min="-10"
                    max="-1"
                    value={disappointModal.self_rating}
                    onChange={(e) =>
                      setDisappointModal({
                        ...disappointModal,
                        self_rating: e.target.value,
                      })
                    }
                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-start gap-2.5">
              <button
                type="button"
                onClick={() => handleSaveDisappoint(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                Save &amp; Close
              </button>
              <button
                type="button"
                onClick={() => handleSaveDisappoint(false)}
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white border border-orange-600 text-xs font-bold shadow-2xs cursor-pointer transition-colors"
              >
                Save &amp; New
              </button>
              <button
                type="button"
                onClick={() => setDisappointModal(null)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (inline) {
    return studioContent;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-6xl">
        {studioContent}
      </div>
    </div>
  );
}
