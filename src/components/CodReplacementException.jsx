import React, {useState, useRef} from 'react';
import {staffRequest} from './orderStaffApi';

// Explicit staff-only attestation. Customers cannot mark a replacement unavailable.
export default function CodReplacementException({request, onChanged}) {
  const sale = request?.sale || {};
  const eligible = request?.type === 'REPLACE' && ['REQUESTED','APPROVED','RECEIVED'].includes(String(request?.status))
    && String(sale.payment_method).toUpperCase() === 'COD' && Number(sale.totals?.policy_version) >= 4
    && !request.refund_exception_reason && request.refund_status !== 'REFUNDED';
  const [reason,setReason] = useState('DAMAGED');
  const [note,setNote] = useState('');
  const [confirmed,setConfirmed] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const lock = useRef(false);
  if (!eligible) return request?.refund_exception_reason ? <p>Full-refund exception verified: {request.refund_exception_reason}. Refund amount requires the usual inspection and transfer confirmation.</p> : null;
  async function submit() {
    if(lock.current || !confirmed || note.trim().length < 15)return;
    lock.current=true;setBusy(true);setError('');
    try {
      await staffRequest(`/returns/${request.id}/replacement-unavailable`,{reason,note,stock_unavailable_confirmed:true});
      await onChanged();
    } catch(e) {setError(e?.message || 'Unable to verify replacement availability.');}
    finally {lock.current=false;setBusy(false);}
  }
  return <div className="rr-action-section" aria-label="Replacement stock unavailable decision">
    <h3>Replacement unavailable — full-refund exception</h3>
    <p>Only confirm this after verifying the requested damaged/size-related replacement cannot be supplied. The selected COD advance becomes refundable. The customer must still return the item and inspection must be completed before transfer.</p>
    {error && <p role="alert" className="v1ops-error">{error}</p>}
    <label>Verified issue<select value={reason} onChange={e=>setReason(e.target.value)} disabled={busy}><option value="DAMAGED">Damaged item</option><option value="SIZE_ISSUE">Size issue</option></select></label>
    <label>Stock check and decision note (at least 15 characters)<textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000} disabled={busy} /></label>
    <label><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)} /> I verified there is no suitable replacement stock and I authorise a full refund, subject to return inspection and statutory rights.</label>
    <button disabled={busy||!confirmed||note.trim().length<15} onClick={()=>void submit()}>{busy?'Saving verification...':'Confirm replacement unavailable'}</button>
  </div>;
}
