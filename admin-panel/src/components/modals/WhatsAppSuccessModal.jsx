import { useState, useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { openWhatsAppChat } from '../../utils/whatsappHelper';

// Authentic WhatsApp SVG Icon
const WhatsAppIcon = ({ className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    stroke="currentColor"
    strokeWidth="0"
    fill="currentColor"
    className={className}
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

const WhatsAppSuccessModal = ({
  isOpen,
  onClose,
  data = {}
}) => {
  const { name = '', phone = '', accountType = 'user', action = 'block', reason = '' } = data;
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const entityTitle = accountType === 'host' ? 'Host' : 'User';
  const isActivation = action === 'activate' || action === 'unblock';
  const actionTitle = isActivation ? 'Activated' : (action === 'delete' ? 'Deleted' : 'Blocked');
  const mainTitle = `${entityTitle} ${actionTitle} Successfully`;

  const handleOpenWhatsApp = () => {
    setModalError('');
    const success = openWhatsAppChat({
      phone,
      name,
      accountType,
      action,
      reason,
      onError: (err) => setModalError(err)
    });
    if (!success && !phone) {
      setModalError(`Registered mobile number is not available for this ${entityTitle.toLowerCase()}.`);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 backdrop-blur-sm transition-opacity" onClick={onClose}>
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-screen items-center justify-center p-4">
          <div
            className="relative bg-white rounded-2xl shadow-2xl ring-1 ring-slate-200 w-full max-w-md overflow-hidden transform transition-all animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 pb-4 border-b border-slate-100">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0 ring-1 ring-emerald-100">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-display text-slate-900">{mainTitle}</h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Account for <span className="font-semibold text-slate-800">{name || entityTitle}</span> has been {actionTitle.toLowerCase()}.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                  {modalError}
                </div>
              )}

              {/* Details Box */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{entityTitle}:</span>
                  <span className="font-semibold text-slate-800">{name || entityTitle}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Registered Phone:</span>
                  {phone ? (
                    <span className="font-semibold font-mono text-slate-800">{phone}</span>
                  ) : (
                    <span className="text-xs font-medium bg-amber-50 px-2 py-0.5 rounded text-amber-800 border border-amber-200">
                      Not Available
                    </span>
                  )}
                </div>
                {isActivation ? (
                  <div className="pt-2 border-t border-slate-200/60 flex justify-between items-center">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status:</span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                      Active / Reactivated
                    </span>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-200/60">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Reason for {action === 'delete' ? 'Deletion' : 'Blocking'}:
                    </span>
                    <p className="text-sm font-medium text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {reason || 'Administrative policy review'}
                    </p>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-500 leading-normal">
                {phone
                  ? `Click below to send a pre-filled WhatsApp notification directly to the registered recipient (${phone}).`
                  : 'Registered mobile number is not available for this account.'}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 text-sm font-semibold transition-colors order-2 sm:order-1"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-sm font-semibold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 order-1 sm:order-2"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  <span>Send WhatsApp Notification</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppSuccessModal;
