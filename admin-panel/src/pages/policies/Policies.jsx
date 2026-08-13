import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import policyService from '../../services/policyService';
import { formatDate } from '../../utils/formatters';
import {
  ShieldCheck,
  FileText,
  Ban,
  RotateCcw,
  Lock,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Save,
  Undo2,
  Layers
} from 'lucide-react';

const REQUIRED_POLICIES = [
  {
    type: 'privacy',
    title: 'Privacy Policy',
    defaultTitle: 'Privacy Policy',
    saveBtnLabel: 'Save Privacy Policy',
    description: 'Outlines customer data collection, user privacy, consent terms, and data retention policies.',
    icon: ShieldCheck,
    badgeColor: 'text-indigo-600 bg-indigo-50 ring-indigo-500/20'
  },
  {
    type: 'terms',
    title: 'Terms & Conditions',
    defaultTitle: 'Terms & Conditions',
    saveBtnLabel: 'Save Terms & Conditions',
    description: 'Defines user terms of service, customer responsibilities, vehicle usage, and liability rules.',
    icon: FileText,
    badgeColor: 'text-blue-600 bg-blue-50 ring-blue-500/20'
  },
  {
    type: 'cancellation',
    title: 'Cancellation Policy',
    defaultTitle: 'Cancellation Policy',
    saveBtnLabel: 'Save Cancellation Policy',
    description: 'Specifies trip cancellation cutoff times, cancellation charges, penalty slabs, and exceptions.',
    icon: Ban,
    badgeColor: 'text-amber-600 bg-amber-50 ring-amber-500/20'
  },
  {
    type: 'refund',
    title: 'Refund Policy',
    defaultTitle: 'Refund Policy',
    saveBtnLabel: 'Save Refund Policy',
    description: 'Explains refund processing windows, security deposit refunds, deductions, and payment reversals.',
    icon: RotateCcw,
    badgeColor: 'text-emerald-600 bg-emerald-50 ring-emerald-500/20'
  },
  {
    type: 'security',
    title: 'Security Policy',
    defaultTitle: 'Security Policy',
    saveBtnLabel: 'Save Security Policy',
    description: 'Specifies vehicle telemetry standards, account safety, anti-fraud rules, and access control.',
    icon: Lock,
    badgeColor: 'text-purple-600 bg-purple-50 ring-purple-500/20'
  }
];

const PolicyCard = memo(({ 
  config, 
  policyData, 
  onSave, 
  saving 
}) => {
  const Icon = config.icon;
  
  // Local editable form state
  const [content, setContent] = useState(policyData?.content || '');
  const [isPublished, setIsPublished] = useState(policyData?.is_published ?? true);
  const [validationError, setValidationError] = useState('');

  // Sync state when policyData changes from upstream
  useEffect(() => {
    setContent(policyData?.content || '');
    setIsPublished(policyData?.is_published ?? true);
    setValidationError('');
  }, [policyData]);

  // Determine if user made changes
  const isDirty = useMemo(() => {
    const originalContent = policyData?.content || '';
    const originalPublished = policyData?.is_published ?? true;
    return content !== originalContent || isPublished !== originalPublished;
  }, [content, isPublished, policyData]);

  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [content]);

  const charCount = content.length;

  const handleReset = () => {
    setContent(policyData?.content || '');
    setIsPublished(policyData?.is_published ?? true);
    setValidationError('');
  };

  const handleSaveClick = () => {
    if (!content || content.trim().length === 0) {
      setValidationError(`${config.title} content cannot be empty.`);
      return;
    }
    setValidationError('');
    onSave(config.type, {
      content: content.trim(),
      is_published: isPublished,
      title: policyData?.title || config.title
    });
  };

  const formattedUpdatedAt = useMemo(() => {
    if (!policyData?.updated_at) return 'Not updated yet';
    try {
      const d = new Date(policyData.updated_at);
      if (isNaN(d.getTime())) return policyData.updated_at;
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return formatDate(policyData.updated_at);
    }
  }, [policyData?.updated_at]);

  return (
    <Card className="transition-all duration-200 hover:shadow-md border border-slate-200/80 bg-white">
      <div className="space-y-4">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-start sm:items-center gap-3">
            <div className={`p-2.5 rounded-xl ${config.badgeColor} ring-1 shrink-0`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-bold font-display text-slate-900 tracking-tight">
                  {policyData?.title || config.title}
                </h2>
                {/* Status Badge */}
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 ${
                  isPublished 
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' 
                    : 'bg-amber-50 text-amber-700 ring-amber-600/20'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isPublished ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {isPublished ? 'Published' : 'Unpublished'}
                </span>
                {isDirty && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-50 text-blue-700 ring-1 ring-blue-500/20">
                    Unsaved Changes
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                {config.description}
              </p>
            </div>
          </div>

          {/* Right Controls: Publish Toggle */}
          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-slate-700">
              <span className="text-slate-500">Status:</span>
              <div className="relative inline-flex items-center">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  disabled={saving}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
              </div>
              <span className={isPublished ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                {isPublished ? 'Live' : 'Draft'}
              </span>
            </label>
          </div>
        </div>

        {/* Textarea Editor Area */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
            <span className="font-medium text-slate-700">Policy Content</span>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span>{wordCount} words</span>
              <span>•</span>
              <span>{charCount} characters</span>
            </div>
          </div>

          <textarea
            rows={8}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (validationError) setValidationError('');
            }}
            disabled={saving}
            placeholder={`Enter ${config.title} text here...`}
            className={`
              w-full p-4 text-sm rounded-xl border font-sans transition-all leading-relaxed
              focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500
              disabled:bg-slate-50 disabled:cursor-not-allowed
              ${validationError ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white'}
            `}
          />

          {validationError && (
            <p className="text-xs text-rose-600 font-medium flex items-center gap-1.5 mt-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {validationError}
            </p>
          )}
        </div>

        {/* Footer Meta & Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100/80">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>Last updated: <strong className="text-slate-700 font-medium">{formattedUpdatedAt}</strong></span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {isDirty && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={saving}
                className="text-slate-600 hover:text-slate-900"
              >
                <Undo2 className="h-3.5 w-3.5 mr-1.5" />
                Discard
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveClick}
              loading={saving}
              disabled={saving || (!isDirty && !!policyData?.content)}
              className="min-w-[170px]"
            >
              <Save className="h-3.5 w-3.5 mr-1.5" />
              {saving ? 'Saving...' : config.saveBtnLabel}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
});

PolicyCard.displayName = 'PolicyCard';

const Policies = () => {
  const [policies, setPolicies] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingKey, setSavingKey] = useState(null); // 'privacy' | 'terms' | etc.
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', message: string }

  const showToast = useCallback((message, type = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchPolicies = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await policyService.getPolicies();
      
      const mapped = {};
      (data || []).forEach(p => {
        if (p.policy_type) {
          mapped[p.policy_type.toLowerCase()] = p;
        }
      });

      setPolicies(mapped);
    } catch (err) {
      console.error('Failed to fetch policies:', err);
      const msg = err.response?.data?.message || err.message || 'Unable to load policies. Please check your backend connection and try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPolicies();
  }, [fetchPolicies]);

  const handleSavePolicy = useCallback(async (policyType, payload) => {
    try {
      setSavingKey(policyType);
      const updated = await policyService.updatePolicy(policyType, payload);
      
      // Update local state in-place without page reload
      setPolicies(prev => ({
        ...prev,
        [policyType]: updated
      }));

      showToast(`${updated?.title || 'Policy'} updated successfully.`, 'success');
    } catch (err) {
      console.error(`Failed to update ${policyType} policy:`, err);
      const errorMsg = err.response?.data?.message || 'Failed to update policy. Please try again.';
      showToast(errorMsg, 'error');
    } finally {
      setSavingKey(null);
    }
  }, [showToast]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* Toast Notification */}
      {toast && (
        <div className={`
          fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl flex items-center space-x-2.5 border text-sm animate-fade-in
          ${toast.type === 'success' 
            ? 'bg-slate-900 text-white border-slate-800' 
            : 'bg-rose-900 text-white border-rose-800'}
        `}>
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" />
          )}
          <span className="font-medium">{toast.message}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold font-display text-slate-900 tracking-tight">
              Policies Management
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 ring-1 ring-blue-600/10">
              <Sparkles className="h-3 w-3 mr-1" />
              Live CMS
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Manage and update the policies displayed in the application.
          </p>
        </div>

        {/* Quick summary stats badge */}
        {!loading && !error && (
          <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-600 self-start sm:self-auto shadow-xs">
            <Layers className="h-4 w-4 text-slate-400" />
            <span>Active Policies: <strong className="text-slate-900">5</strong></span>
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-6">
          <LoadingSkeleton type="card" count={5} />
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <ErrorState
          title="Unable to Load Policies"
          message={error}
          onRetry={fetchPolicies}
        />
      )}

      {/* Policies List Cards */}
      {!loading && !error && (
        <div className="space-y-6">
          {REQUIRED_POLICIES.map((config) => {
            const policyData = policies[config.type] || {
              policy_type: config.type,
              title: config.defaultTitle,
              content: '',
              is_published: true
            };

            return (
              <PolicyCard
                key={config.type}
                config={config}
                policyData={policyData}
                onSave={handleSavePolicy}
                saving={savingKey === config.type}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default memo(Policies);
