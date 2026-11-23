// src/components/hr/modals/HrOnboardingEmailPreviewModal.jsx
// Visual preview of the Onboarding Process Email sent to the new employee

import React from 'react';
import {
  X,
  Mail,
  Copy,
  ExternalLink,
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  User,
  Building,
} from 'lucide-react';
import toast from 'react-hot-toast';
import logoImg from '../../../assets/images.png';

export default function HrOnboardingEmailPreviewModal({
  isOpen,
  onClose,
  record,
}) {
  if (!isOpen || !record) return null;

  const loginUrl = window.location.origin + '/login';

  const handleCopyCredentials = () => {
    const text = `Latitude TechnoLabs Portal Access:\nLogin URL: ${loginUrl}\nEmail: ${record.email}\nTemporary Password: ${record.temporaryPassword || 'Welcome@2026'}`;
    navigator.clipboard.writeText(text);
    toast.success('Credentials copied to clipboard!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full my-6 flex flex-col max-h-[92vh] overflow-hidden text-slate-900 font-sans">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#DDEBF7] via-[#D6EAF8] to-[#EAECEE] p-5 sm:p-6 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white shadow-2xs flex items-center justify-center text-slate-800">
              <Mail size={20} className="text-slate-800" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md uppercase tracking-wider">
                  Email Dispatched
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  {record.emailSentDate || 'Today'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5">
                Onboarding Invitation &amp; Profile Setup Email
              </h3>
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

        {/* Modal Content - Simulated Company Email Client */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#f8fafc]">
          {/* Email Envelope Headers */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-500 border-b border-slate-100 pb-2">
              <span className="font-bold text-slate-700">From:</span>
              <span className="font-mono text-slate-800">People Operations &lt;hr@latitudetechnolabs.org&gt;</span>
            </div>
            <div className="flex items-center justify-between text-slate-500 border-b border-slate-100 pb-2">
              <span className="font-bold text-slate-700">To:</span>
              <span className="font-mono font-bold text-indigo-700">{record.employeeName} &lt;{record.email}&gt;</span>
            </div>
            <div className="flex items-center justify-between text-slate-500">
              <span className="font-bold text-slate-700">Subject:</span>
              <span className="font-bold text-slate-900">
                Welcome to Latitude TechnoLabs – Complete Your Employee Profile &amp; Onboarding
              </span>
            </div>
          </div>

          {/* Email Letter Body */}
          <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
            {/* Branding Logo */}
            <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
              <img
                src={logoImg}
                alt="Latitude TechnoLabs"
                className="h-9 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Official HR Communication
              </span>
            </div>

            {/* Greeting */}
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Dear {record.employeeName},
              </h2>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Welcome to <strong>Latitude TechnoLabs</strong>! We are thrilled to have you join our{' '}
                <strong className="text-slate-900">{record.department}</strong> department as{' '}
                <strong className="text-slate-900">{record.jobTitle}</strong>.
              </p>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Your employee profile has been created with your basic employment records. To complete your onboarding, please log in to the employee portal and fill out your full employee profile.
              </p>
            </div>

            {/* Credentials Card */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                Your Portal Login Credentials:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px]">Portal Login URL:</span>
                  <a
                    href={loginUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-indigo-700 font-bold hover:underline truncate block"
                  >
                    {loginUrl}
                  </a>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Registered Email:</span>
                  <span className="font-mono text-slate-900 font-bold">{record.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Temporary Password:</span>
                  <span className="font-mono text-slate-900 font-bold bg-white px-2 py-0.5 rounded-md border border-slate-200 inline-block">
                    {record.temporaryPassword || 'Welcome@2026'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Joining Date:</span>
                  <span className="font-mono text-slate-900 font-bold">{record.joiningDate}</span>
                </div>
              </div>
            </div>

            {/* Next Steps for Employee */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                What you need to complete in your profile:
              </h4>
              <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-5">
                <li>
                  <strong>Personal &amp; Emergency Details:</strong> Date of Birth, Gender, Blood Group, Emergency Contact Name &amp; Phone.
                </li>
                <li>
                  <strong>Identity Documents:</strong> Upload clear copies of Aadhaar Card and PAN Card.
                </li>
                <li>
                  <strong>Academic Records:</strong> Upload your 10th, 12th, and Graduation marksheets or degrees.
                </li>
                <li>
                  <strong>Banking &amp; PF:</strong> Direct deposit bank account details and UAN / Provident Fund number.
                </li>
              </ul>
            </div>

            {/* Sign-off */}
            <div className="pt-4 border-t border-slate-100 text-xs text-slate-500">
              <p className="font-bold text-slate-800">Warm Regards,</p>
              <p className="font-semibold text-slate-700">People Operations &amp; HR Team</p>
              <p className="text-[11px] text-slate-400">Latitude TechnoLabs Pvt. Ltd.</p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyCredentials}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Copy size={14} />
            <span>Copy Login Credentials</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
