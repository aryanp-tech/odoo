// src/components/it/ItTicketActionModal.jsx
// Interactive Ticket Action Modal for IT Administrators
// Provides three distinct options:
// 1. Open: Issue is active/work in progress (ticket remains open).
// 2. Resolve: Issue has been resolved, but ticket remains open for verification.
// 3. Close: Provides the permanent solution and permanently closes the ticket.

import React, { useState } from 'react';
import {
  X,
  Laptop,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Lock,
  RotateCcw,
  Send,
  FileText,
  User,
  Calendar,
  ShieldAlert,
  Check,
  Tag,
  MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ItTicketActionModal({
  isOpen,
  ticket,
  onClose,
  onUpdateTicketStatus,
  currentUser,
}) {
  const [selectedAction, setSelectedAction] = useState(
    ticket?.status === 'Closed' ? 'close' : ticket?.status === 'Resolved' ? 'resolve' : 'open'
  );
  const [solutionText, setSolutionText] = useState(ticket?.solution || '');
  const [resolutionNotes, setResolutionNotes] = useState(ticket?.resolutionNotes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !ticket) return null;

  const handleSubmitAction = async (e) => {
    e.preventDefault();

    if (selectedAction === 'close') {
      if (!solutionText.trim()) {
        toast.error('Please provide the permanent solution before closing the ticket.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (onUpdateTicketStatus) {
        await onUpdateTicketStatus({
          ticketId: ticket.id,
          rawId: ticket.rawId,
          action: selectedAction, // 'open' | 'resolve' | 'close'
          status: selectedAction === 'close' ? 'Closed' : selectedAction === 'resolve' ? 'Resolved' : 'Open',
          solution: selectedAction === 'close' ? solutionText.trim() : ticket.solution,
          resolutionNotes: selectedAction === 'resolve' ? resolutionNotes.trim() : ticket.resolutionNotes,
          closedDate: selectedAction === 'close' ? new Date().toISOString() : ticket.closedDate,
          solveDate: selectedAction === 'resolve' || selectedAction === 'close' ? new Date().toISOString() : ticket.solveDate,
          technician: currentUser?.name || 'IT Administrator',
        });
      }

      const actionLabel =
        selectedAction === 'close'
          ? 'permanently closed with solution'
          : selectedAction === 'resolve'
          ? 'marked as resolved (still open for monitoring)'
          : 'set to Open';
      toast.success(`Ticket ${ticket.id} ${actionLabel}!`);
      onClose();
    } catch (err) {
      console.error('Failed to update ticket action:', err);
      toast.error('Failed to update ticket status in Odoo');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPriorityBadge = (p) => {
    if (p === 'Urgent') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <ShieldAlert size={12} /> Urgent
        </span>
      );
    }
    if (p === 'High') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
          High
        </span>
      );
    }
    if (p === 'Medium') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
          Medium
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
        Low
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-3xl w-full my-6 flex flex-col max-h-[92vh] overflow-hidden text-slate-900 font-sans">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#DDEBF7] via-[#D6EAF8] to-[#EAECEE] text-slate-900 p-5 sm:p-6 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/90 text-slate-900 flex items-center justify-center font-bold shadow-2xs shrink-0">
              <Laptop size={22} className="text-slate-800" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-black text-slate-900 bg-white/90 px-2 py-0.5 rounded-md shadow-2xs">
                  {ticket.id}
                </span>
                <span className="text-xs text-slate-500 font-semibold">•</span>
                <span className="text-xs font-bold text-slate-700">{ticket.category || 'IT Department Help'}</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5">
                {ticket.subject}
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

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* Metadata Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Requester
              </span>
              <div className="text-xs font-black text-slate-900">{ticket.requester}</div>
              <div className="text-[11px] text-slate-500 font-medium truncate">{ticket.email || 'Internal User'}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Priority &amp; Department
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                {getPriorityBadge(ticket.priority)}
                <span className="text-xs font-bold text-slate-700">{ticket.department || 'IT Support'}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Current Status
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                {ticket.status === 'Closed' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
                    <Lock size={12} /> Closed
                  </span>
                ) : ticket.status === 'Resolved' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <CheckCircle2 size={12} /> Resolved (Open)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-50 text-sky-800 border border-sky-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                    Open
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Issue Details Box */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <FileText size={14} className="text-slate-600" />
              <span>Reported Issue Details</span>
            </h4>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed max-h-48 overflow-y-auto font-sans">
              <div
                dangerouslySetInnerHTML={{ __html: ticket.description }}
                className="prose prose-xs max-w-none text-slate-800"
              />
            </div>
          </div>

          {/* Existing Solution/Resolution Notice (if present) */}
          {ticket.solution && (
            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1">
              <div className="flex items-center gap-2 text-xs font-black text-emerald-950">
                <CheckCircle2 size={15} className="text-emerald-700" />
                <span>Recorded Permanent Solution</span>
                {ticket.closedDate && (
                  <span className="text-[10px] font-normal text-emerald-800 font-mono">
                    ({new Date(ticket.closedDate).toLocaleDateString('en-GB')})
                  </span>
                )}
              </div>
              <p className="text-xs text-emerald-900 leading-relaxed font-medium pl-6">
                {ticket.solution}
              </p>
            </div>
          )}

          {/* IT ADMINISTRATOR ACTION SELECTOR (The Three Core Options) */}
          <form onSubmit={handleSubmitAction} className="space-y-5 pt-2">
            <div>
              <label className="text-xs font-black text-slate-900 block mb-2">
                Select IT Ticket Lifecycle Action:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* OPTION 1: OPEN */}
                <div
                  onClick={() => setSelectedAction('open')}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                    selectedAction === 'open'
                      ? 'bg-sky-50/90 border-sky-600 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          selectedAction === 'open' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selectedAction === 'open' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="text-xs font-black text-slate-900">1. Open</span>
                    </div>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-sky-100 text-sky-800">
                      Active
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Still open. Ticket is active and currently under investigation or in progress.
                  </p>
                </div>

                {/* OPTION 2: RESOLVE */}
                <div
                  onClick={() => setSelectedAction('resolve')}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                    selectedAction === 'resolve'
                      ? 'bg-amber-50/90 border-amber-600 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          selectedAction === 'resolve' ? 'border-amber-600 bg-amber-600' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selectedAction === 'resolve' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="text-xs font-black text-slate-900">2. Resolve</span>
                    </div>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                      Resolved
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Issue is resolved, but ticket remains open for verification &amp; user monitoring.
                  </p>
                </div>

                {/* OPTION 3: CLOSE */}
                <div
                  onClick={() => setSelectedAction('close')}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                    selectedAction === 'close'
                      ? 'bg-emerald-50/90 border-emerald-600 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          selectedAction === 'close' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selectedAction === 'close' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="text-xs font-black text-slate-900">3. Close</span>
                    </div>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      Permanent
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Provide the final solution and permanently close the support ticket.
                  </p>
                </div>
              </div>
            </div>

            {/* ACTION-SPECIFIC INPUTS */}
            {selectedAction === 'close' && (
              <div className="p-4.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5 animate-in fade-in duration-150">
                <label className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-700" />
                  <span>Permanent Solution / Fix Details (Required to Close):</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={solutionText}
                  onChange={(e) => setSolutionText(e.target.value)}
                  placeholder="e.g. Replaced faulty DDR4 RAM module with 16GB Kingston OEM stick, ran memory diagnostics, tested boot sequence and returned device to employee."
                  className="w-full p-3 bg-white border border-emerald-300 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-emerald-600"
                />
                <p className="text-[11px] text-emerald-800 font-medium">
                  This solution will be permanently saved on the ticket record and visible to both employee and management.
                </p>
              </div>
            )}

            {selectedAction === 'resolve' && (
              <div className="p-4.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5 animate-in fade-in duration-150">
                <label className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                  <Clock size={15} className="text-amber-700" />
                  <span>Technical Resolution Notes (Optional):</span>
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="e.g. Wi-Fi certificate re-installed on employee MacBook; asked user to verify connectivity over the next 24 hours before final closing."
                  className="w-full p-3 bg-white border border-amber-300 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-amber-600"
                />
                <p className="text-[11px] text-amber-800 font-medium">
                  The issue is marked as resolved, but the ticket remains open in the queue for confirmation.
                </p>
              </div>
            )}

            {selectedAction === 'open' && (
              <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-1 animate-in fade-in duration-150">
                <div className="text-xs font-black text-sky-950 flex items-center gap-1.5">
                  <RotateCcw size={14} className="text-sky-700" />
                  <span>Ticket Status: Active &amp; Open</span>
                </div>
                <p className="text-[11px] text-sky-900">
                  Ticket will be set to Open. It will remain in the active queue for IT team handling.
                </p>
              </div>
            )}

            {/* Bottom Actions */}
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
                className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black shadow-xs transition-colors cursor-pointer disabled:opacity-50 ${
                  selectedAction === 'close'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : selectedAction === 'resolve'
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-[#D4E6F1] hover:bg-[#D6EAF8] text-slate-900'
                }`}
              >
                {selectedAction === 'close' ? (
                  <>
                    <Lock size={14} />
                    <span>{isSubmitting ? 'Closing Ticket...' : 'Give Solution & Permanently Close'}</span>
                  </>
                ) : selectedAction === 'resolve' ? (
                  <>
                    <CheckCircle2 size={14} />
                    <span>{isSubmitting ? 'Resolving...' : 'Mark Resolved (Keep Open)'}</span>
                  </>
                ) : (
                  <>
                    <RotateCcw size={14} />
                    <span>{isSubmitting ? 'Updating...' : 'Set Ticket to Open'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}