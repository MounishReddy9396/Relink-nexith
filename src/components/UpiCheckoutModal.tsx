import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Loader2, ShieldCheck, Smartphone } from 'lucide-react';
import type { Match } from '@/types';
import { EXPRESS_FEE, matchTotal, generateTransactionId } from '@/types';
import { Modal, ErrorNote } from './ui';

interface Props {
  open: boolean;
  onClose: () => void;
  match: Match | null;
  includeExpress: boolean;
  onPaid: (transactionId: string) => Promise<void>;
}

export function UpiCheckoutModal({ open, onClose, match, includeExpress, onPaid }: Props) {
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (!match) return null;

  const itemPrice = match?.listingType === 'commercial' ? match?.price || 0 : 0;
  const express = includeExpress ? EXPRESS_FEE : 0;
  const total = itemPrice + express;
  const upiString = `upi://pay?pa=relink@upi&pn=RELINK%20Rescue&am=${total}.00&cu=INR&tn=${encodeURIComponent(
    match?.requestName || 'RELINK order',
  )}`;

  async function verify() {
    setVerifying(true);
    setError(null);
    // Simulated 1.5s UPI verification.
    await new Promise((r) => setTimeout(r, 1500));
    try {
      const txId = generateTransactionId();
      await onPaid(txId);
      setDone(txId);
      setTimeout(() => {
        setDone(null);
        onClose();
      }, 1600);
    } catch (err) {
      console.error(err);
      setError('Verification failed. Please try again.');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="mb-4 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
          <Smartphone className="h-6 w-6 text-emerald-700" />
        </div>
        <h2 className="text-lg font-bold text-gray-900">UPI Checkout</h2>
        <p className="text-sm text-gray-500">Scan with any UPI app to pay</p>
      </div>

      <div className="mb-4 space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">{match?.requestName || 'Item'}</span>
          <span className="font-medium text-gray-900">₹{itemPrice}</span>
        </div>
        {includeExpress && (
          <div className="flex justify-between">
            <span className="text-gray-500">Express pickup sponsorship</span>
            <span className="font-medium text-gray-900">₹{express}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
          <span>Total</span>
          <span className="text-emerald-700">₹{matchTotal({ ...match, expressFee: includeExpress ? 1 : 0 })}</span>
        </div>
      </div>

      {done ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
          <ShieldCheck className="mx-auto mb-1 h-8 w-8 text-emerald-600" />
          <p className="font-semibold text-emerald-800">Payment Verified</p>
          <p className="font-mono text-xs text-emerald-700">{done}</p>
        </div>
      ) : (
        <div className="mb-4 flex justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-4">
          {/* Scanner frame with corner brackets */}
          <div className="relative rounded-lg bg-white p-3">
            <span className="absolute -left-1 -top-1 h-5 w-5 rounded-tl-lg border-l-4 border-t-4 border-emerald-600" />
            <span className="absolute -right-1 -top-1 h-5 w-5 rounded-tr-lg border-r-4 border-t-4 border-emerald-600" />
            <span className="absolute -bottom-1 -left-1 h-5 w-5 rounded-bl-lg border-b-4 border-l-4 border-emerald-600" />
            <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-br-lg border-b-4 border-r-4 border-emerald-600" />
            <QRCodeSVG value={upiString} size={180} level="M" />
          </div>
        </div>
      )}

      <div className="mb-4 flex items-center justify-center gap-4 text-xs font-semibold text-gray-500">
        <span>Works with GPay</span>
        <span>PhonePe</span>
        <span>Paytm</span>
      </div>

      <ErrorNote message={error} />

      <button
        type="button"
        onClick={verify}
        disabled={verifying || !!done}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
        {verifying ? 'Verifying payment...' : 'Verify Payment'}
      </button>
    </Modal>
  );
}
