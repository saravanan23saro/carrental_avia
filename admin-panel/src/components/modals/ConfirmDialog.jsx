import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, X, Loader2 } from 'lucide-react';

const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  actionName,
  entityLabel = 'User',
  entityName = '',
  entityPhone = '',
  showReasonField = false,
  requireReason = false,
  reasonPlaceholder = 'Please provide a reason...',
  reasonLabel = 'Reason',
  isLoading = false,
  loadingText = '',
  variant = 'danger'
}) => {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const maxLength = 500;

  const handleClose = useCallback(() => {
    if (isLoading) return;
    setReason('');
    setTouched(false);
    onClose();
  }, [isLoading, onClose]);

  const isReasonEmpty = reason.trim().length === 0;
  const isInvalid = requireReason && isReasonEmpty;

  const handleConfirm = () => {
    if (isLoading) return;
    if (requireReason && isReasonEmpty) {
      setTouched(true);
      return;
    }
    onConfirm(reason.trim());
  };

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setTouched(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen && !isLoading) {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, isLoading, handleClose]);

  if (!isOpen) return null;

  const Icon = variant === 'danger' ? AlertTriangle : CheckCircle2;
  const iconColorClass = variant === 'danger' ? 'text-rose-600' : 'text-emerald-600';
  const confirmButtonClass = variant === 'danger'
    ? 'bg-rose-600 hover:bg-rose-500 focus:ring-rose-500'
    : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500';

  const shouldDisableSubmit = isLoading || (requireReason && isReasonEmpty);

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 backdrop-blur-sm transition-opacity" onClick={handleClose}>
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-screen items-center justify-center p-4">
          <div
            className="relative bg-white rounded-2xl shadow-2xl ring-1 ring-slate-200 w-full max-w-md overflow-hidden transform transition-all animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className={`p-2.5 rounded-xl shrink-0 ${variant === 'danger' ? 'bg-rose-50' : 'bg-emerald-50'}`}>
                    <Icon className={`h-6 w-6 ${iconColorClass}`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-display text-slate-900">{title}</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{message}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isLoading}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
                  title="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body with Entity Details and Reason Field */}
            <div className="p-6 pt-4 space-y-4">
              {(entityName || entityPhone) && (
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 space-y-2">
                  {entityName && (
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {entityLabel || 'User'}:
                      </span>
                      <span className="text-sm font-bold text-slate-900">{entityName}</span>
                    </div>
                  )}
                  {entityPhone && (
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Registered Phone:
                      </span>
                      <span className="text-sm font-semibold font-mono text-slate-800">{entityPhone}</span>
                    </div>
                  )}
                </div>
              )}

              {showReasonField && (
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      {reasonLabel} {requireReason && <span className="text-rose-500">*</span>}
                    </label>
                    <span className="text-xs text-slate-400">
                      {reason.length}/{maxLength}
                    </span>
                  </div>

                  <textarea
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-sm transition-all focus:outline-none focus:ring-2 bg-slate-50/50 focus:bg-white resize-none ${
                      touched && isInvalid
                        ? 'border-rose-400 focus:ring-rose-400 focus:border-rose-400 bg-rose-50/30'
                        : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'
                    }`}
                    rows="3"
                    maxLength={maxLength}
                    value={reason}
                    disabled={isLoading}
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (touched && e.target.value.trim()) {
                        setTouched(false);
                      }
                    }}
                    placeholder={reasonPlaceholder}
                    autoFocus
                  />

                  {touched && isInvalid && (
                    <p className="text-xs text-rose-600 font-medium animate-fade-in">
                      Please enter a valid reason to proceed.
                    </p>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isLoading}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 text-sm font-semibold transition-colors disabled:opacity-50 focus:outline-none"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={shouldDisableSubmit}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-white rounded-xl text-sm font-semibold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${confirmButtonClass}`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{loadingText || 'Processing...'}</span>
                    </>
                  ) : (
                    <span>{actionName || 'Confirm'}</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;

