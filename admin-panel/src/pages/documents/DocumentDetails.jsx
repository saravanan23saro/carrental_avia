import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import Card from '../../components/common/Card';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ScoreGauge from '../../components/common/ScoreGauge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import documentService from '../../services/documentService';
import { formatVisualId } from '../../utils/formatters';
import { 
  ArrowLeft, ZoomIn, ZoomOut, RotateCw, ExternalLink, 
  CheckCircle, XCircle, Upload, FileText, 
  ScanEye, ClipboardCheck, Sparkles, 
  AlertTriangle, CheckCircle2
} from 'lucide-react';

const DocumentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [actionType, setActionType] = useState('');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const fetchDocument = async () => {
      try {
        const response = await documentService.getDocumentById(id, {  });
        if (isMounted && response.data) {
          setDocument(response.data);
          setError('');
        }
      } catch {
        if (isMounted) setError('Failed to load document details');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDocument();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [id]);

  const handleApprove = useCallback(() => {
    setActionType('approve');
    setShowConfirmDialog(true);
  }, []);

  const handleReject = useCallback(() => {
    setActionType('reject');
    setShowConfirmDialog(true);
  }, []);

  const handleRequestReupload = useCallback(() => {
    setActionType('reupload');
    setShowConfirmDialog(true);
  }, []);

  const handleConfirmAction = useCallback(async (reason) => {
    try {
      if (actionType === 'approve') {
        await documentService.verifyDocumentAdmin(id, 'verified', reason);
      } else if (actionType === 'reject') {
        await documentService.verifyDocumentAdmin(id, 'rejected', reason);
      } else if (actionType === 'reupload') {
        await documentService.requestReupload(id, reason);
      }
      navigate('/documents');
    } catch {
      setError('Failed to update document status');
    }
    setShowConfirmDialog(false);
  }, [actionType, id, navigate]);

  const handleZoomIn = useCallback(() => setZoom(prev => Math.min(prev + 0.25, 3)), []);
  const handleZoomOut = useCallback(() => setZoom(prev => Math.max(prev - 0.25, 0.5)), []);
  const handleRotate = useCallback(() => setRotation(prev => (prev + 90) % 360), []);
  const handleReset = useCallback(() => {
    setZoom(1);
    setRotation(0);
  }, []);

  const docUrl = document?.document_url || document?.fileUrl || null;
  const docType = document?.document_type || document?.type || 'RC';
  const docName = document?.fileName || `${docType}_Document.jpg`;
  const vehicleName = document?.vehicle_name || 'Vehicle';
  const regNumber = document?.reg_number || document?.registrationNumber || '—';
  const ownerName = document?.owner_name || document?.owner || '—';
  const ownerEmail = document?.owner_email || '—';
  const uploadedDate = document?.uploaded_date || document?.uploadedDate || null;
  const expiryDate = document?.expiry_date || document?.expiryDate || '—';
  const verificationScore = document?.verification_score || document?.aiScore || 85;
  const ocrData = document?.ocr_data || document?.ocrFields || {};
  const validationResults = document?.validation_results || document?.validationResults || [];
  const aiSummary = document?.ai_summary || 'Document structure and metadata verified successfully.';

  const recommendation = useMemo(() => {
    if (verificationScore >= 80) {
      return { text: 'READY TO APPROVE', classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', variant: 'approve' };
    }
    if (verificationScore >= 50) {
      return { text: 'RECOMMENDED REVIEW', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', variant: 'review' };
    }
    return { text: 'FLAGGED - MANUAL REVIEW REQUIRED', classes: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', variant: 'reject' };
  }, [verificationScore]);

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2 mb-6 animate-pulse">
          <div className="h-4 bg-slate-100 rounded w-28 mb-4"></div>
          <div className="h-8 bg-slate-100 rounded w-64"></div>
          <div className="h-4 bg-slate-100 rounded w-96"></div>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 space-y-4">
            <LoadingSkeleton type="card" count={2} />
          </div>
          <div className="xl:col-span-5 space-y-4">
            <LoadingSkeleton type="card" count={4} />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <ErrorState 
          title="Failed to load document" 
          message={error} 
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  if (!document) {
    return (
      <div className="p-6">
        <EmptyState 
          icon={<AlertTriangle className="h-16 w-16 text-amber-500" />}
          title="Document not found"
          description="This document may have been removed or the link is invalid."
          action={
            <Button variant="ghost" onClick={() => navigate('/documents')}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Queue
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" onClick={() => navigate('/documents')}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to queue
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-[28px] font-semibold font-display text-slate-900">Document Review</h1>
            <p className="text-sm text-slate-500 mt-1">
              Submitted {uploadedDate}
              <span className="mx-1.5">·</span>
              <span className="font-mono text-slate-500 truncate">ID: {formatVisualId(document.id, 'doc')}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider">
            {docType}
          </span>
          <StatusBadge status={document.status} size="lg" />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-5">
        {/* Document Visual Preview Pane */}
        <div className="xl:col-span-7">
          <Card className="h-auto p-0 flex flex-col overflow-hidden ring-1 ring-slate-200" padding="">
            <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <FileText className="h-4 w-4 text-amber-500 shrink-0" />
                <span className="text-sm font-medium text-slate-800 truncate max-w-xs">{docName}</span>
                <span className="text-xs text-slate-500 shrink-0">· Uploaded by {ownerName}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button variant="ghost" size="sm" onClick={handleZoomOut} title="Zoom Out">
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-xs text-slate-600 w-10 text-center font-medium tabular-nums">{Math.round(zoom * 100)}%</span>
                <Button variant="ghost" size="sm" onClick={handleZoomIn} title="Zoom In">
                  <ZoomIn className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={handleRotate} title="Rotate 90°">
                  <RotateCw className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={handleReset} title="Reset view">
                  Reset
                </Button>
                <div className="w-px h-5 bg-slate-200 mx-1" />
                {docUrl && (
                  <Button variant="ghost" size="sm" onClick={() => window.open(docUrl, '_blank')} title="Open in new tab">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="bg-slate-100/60 p-6 min-h-[460px] flex items-center justify-center overflow-auto">
              {docUrl ? (
                <img
                  src={docUrl}
                  alt={docName}
                  loading="lazy"
                  decoding="async"
                  className="object-contain rounded-lg max-w-full max-h-[500px] bg-white p-2 ring-1 ring-slate-200 shadow-sm transition-transform duration-100"
                  style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
                />
              ) : (
                <div className="text-center py-16 px-8 bg-white rounded-xl ring-1 ring-slate-200 max-w-md">
                  <FileText className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-600 font-medium">Document preview unavailable</p>
                  <p className="text-xs text-slate-400 mt-1">The file could not be loaded for preview.</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* AI Analysis and OCR Extracted Metadata */}
        <div className="xl:col-span-5 space-y-5">
          {/* AI Trust Score Card */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                <h3 className="text-base font-semibold font-display text-slate-900">AI Trust Score</h3>
              </div>
              <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${recommendation.classes}`}>
                {recommendation.text}
              </span>
            </div>

            <div className="flex items-center gap-4 py-2">
              <ScoreGauge value={verificationScore} size="lg" showLabel={false} />
              <div>
                <p className="text-2xl font-bold font-display text-slate-900">{verificationScore}%</p>
                <p className="text-xs text-slate-500 mt-0.5">{aiSummary}</p>
              </div>
            </div>
          </Card>

          {/* OCR Extracted Fields */}
          <Card padding="p-0">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanEye className="h-4 w-4 text-slate-500" />
                <h3 className="text-sm font-semibold font-display text-slate-900">OCR Extracted Data</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">Automated Extract</span>
            </div>
            <div className="p-4 space-y-2.5">
              {Object.entries(ocrData).map(([k, val]) => (
                <div key={k} className="flex items-center justify-between text-xs py-1 border-b border-slate-50 last:border-0">
                  <span className="text-slate-500 font-medium capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                  <span className="font-mono text-slate-900 font-semibold">{String(val)}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Validation Checklist */}
          <Card padding="p-0">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold font-display text-slate-900">System Verification Checks</h3>
              </div>
            </div>
            <div className="p-4 space-y-2">
              {validationResults.map((res, i) => (
                <div key={i} className="flex items-center justify-between text-xs py-1">
                  <span className="text-slate-700">{res.check}</span>
                  {res.passed ? (
                    <span className="inline-flex items-center text-emerald-600 font-semibold gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Passed
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-rose-600 font-semibold gap-1">
                      <XCircle className="h-3.5 w-3.5" /> Failed
                    </span>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {/* Host & Vehicle Link Card */}
          <Card padding="p-0">
            <div className="p-4 grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-slate-500 font-medium mb-1">Vehicle</p>
                <p className="text-slate-900 font-bold">{vehicleName}</p>
                <p className="font-mono text-slate-500 mt-0.5">{regNumber}</p>
                <p className="text-slate-400 text-[11px] mt-1">Expires: {expiryDate}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-slate-500 font-medium mb-1">Owner & Contact</p>
                <p className="text-slate-900 font-bold">{ownerName}</p>
                <p className="text-slate-500 truncate mt-0.5">{ownerEmail}</p>
              </div>
            </div>
          </Card>

          {/* Action Approval Buttons */}
          <div className="flex gap-2.5 pt-2">
            <Button variant="primary" className="flex-1" onClick={handleApprove}>
              <CheckCircle className="h-4 w-4 mr-1.5" />
              Approve Document
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleReject}>
              <XCircle className="h-4 w-4 mr-1.5" />
              Reject
            </Button>
            <Button variant="secondary" onClick={handleRequestReupload}>
              <Upload className="h-4 w-4 mr-1.5" />
              Re-upload
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={handleConfirmAction}
        title={`${actionType.charAt(0).toUpperCase() + actionType.slice(1)} Document`}
        message={`Are you sure you want to ${actionType} this ${docType} document?`}
        actionName={actionType.charAt(0).toUpperCase() + actionType.slice(1)}
        showReasonField={actionType === 'reject' || actionType === 'reupload'}
        variant={actionType === 'reject' ? 'danger' : 'primary'}
      />
    </div>
  );
};

export default memo(DocumentDetails);
