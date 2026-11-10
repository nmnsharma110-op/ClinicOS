/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Billing, Invoices & CDAnet Claims
 */

import React, { useEffect, useState } from 'react';
import {
  Receipt,
  Plus,
  DollarSign,
  CreditCard,
  CheckCircle,
  Clock,
  AlertTriangle,
  Printer,
  ChevronRight,
  Shield,
  FileText,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { InvoiceStatus, PaymentTransaction } from '../types';

export const BillingPage: React.FC = () => {
  const {
    invoices,
    createInvoice,
    recordPayment,
    patients,
    currentStaff,
    locations,
    selectedLocationId,
    setSelectedPatientId,
    setPatientProfileTab,
    setActivePage,
    showToast,
  } = useClinic();

  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(invoices[0]?.id || '');
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [isNewInvoiceOpen, setIsNewInvoiceOpen] = useState(false);

  // Record Payment Form
  const [paymentAmount, setPaymentAmount] = useState(100);
  const [paymentMethod, setPaymentMethod] = useState<'Credit Card' | 'Interac Debit' | 'Insurance Direct' | 'Cash'>('Credit Card');
  const [paymentNotes, setPaymentNotes] = useState('');

  // New Invoice Form
  const [invPatientId, setInvPatientId] = useState(patients[0]?.id || 'pat-1');
  const [invDesc, setInvDesc] = useState('Recall Exam & Scaling');
  const [invAmount, setInvAmount] = useState(304.50);

  useEffect(() => {
    if (patients.length && !patients.some(patient => patient.id === invPatientId)) setInvPatientId(patients[0].id);
  }, [patients, invPatientId]);

  const displayedInvoices = invoices.filter((inv) => {
    const matchesLoc = selectedLocationId === 'all' || inv.locationId === selectedLocationId;
    const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;
    return matchesLoc && matchesStatus;
  });

  const activeInvoice = invoices.find((inv) => inv.id === selectedInvoiceId) || invoices[0];
  const invoicePatient = patients.find((p) => p.id === activeInvoice?.patientId);

  // Totals
  const totalBilled = displayedInvoices.reduce((acc, inv) => acc + inv.totalCad, 0);
  const totalCollected = displayedInvoices.reduce((acc, inv) => acc + inv.amountPaidCad, 0);
  const totalOutstanding = displayedInvoices.reduce((acc, inv) => acc + inv.balanceCad, 0);

  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInvoice) return;

    try {
    await recordPayment(activeInvoice.id, {
      date: new Date().toISOString().split('T')[0],
      amountCad: Number(paymentAmount),
      method: paymentMethod,
      recordedBy: currentStaff.name,
      referenceNotes: paymentNotes || `Simulated ${paymentMethod} transaction`,
    });

    setIsRecordPaymentOpen(false);
    setPaymentNotes('');
    } catch (error) { showToast('error', 'Could not record payment', error instanceof Error ? error.message : 'Please try again.'); }
  };

  const handleCreateInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === invPatientId);
    if (!pat) return;

    const locId = pat.assignedLocationId && pat.assignedLocationId !== 'all' ? pat.assignedLocationId : '';
    try {
    await createInvoice({
      patientId: pat.id,
      patientName: `${pat.firstName} ${pat.lastName}`,
      locationId: locId,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'Pending',
      items: [
        {
          id: `item-${Date.now()}`,
          procedureCode: '23112',
          description: invDesc,
          quantity: 1,
          unitPriceCad: Number(invAmount),
          taxCad: 0,
          totalCad: Number(invAmount),
        },
      ],
      subtotalCad: Number(invAmount),
      taxCad: 0,
      totalCad: Number(invAmount),
      amountPaidCad: 0,
      balanceCad: Number(invAmount),
      payments: [],
      insuranceClaimSubmitted: false,
    });

    setIsNewInvoiceOpen(false);
    } catch (error) { showToast('error', 'Could not create invoice', error instanceof Error ? error.message : 'Please try again.'); }
  };

  const handlePrintReceipt = () => {
    showToast('info', 'Receipt Preview Ready', 'Print format formatted for Canadian dental practice records.');
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Clinic Invoices, Payments & CDAnet Claims
          </h2>
          <p className="text-xs text-slate-500">
            Canadian dental ledger with real-time electronic claims, co-payments, and patient receipts.
          </p>
        </div>

        <button
          disabled={!patients.length}
          onClick={() => setIsNewInvoiceOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Invoice</span>
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Total Billed Production
          </span>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
            ${totalBilled.toFixed(2)} CAD
          </div>
          <span className="text-[11px] text-slate-400">Canadian Fee Guide Services</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Collected Remittance
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-600 mt-1">
            ${totalCollected.toFixed(2)} CAD
          </div>
          <span className="text-[11px] text-emerald-700">Received via CDAnet & Patient</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Outstanding Accounts Receivable
          </span>
          <div className="text-2xl font-bold font-mono text-amber-600 mt-1">
            ${totalOutstanding.toFixed(2)} CAD
          </div>
          <span className="text-[11px] text-amber-700">Pending co-pay / Carrier EOB</span>
        </div>
      </div>

      {/* New Invoice Modal */}
      {isNewInvoiceOpen && (
        <form
          onSubmit={handleCreateInvoiceSubmit}
          className="bg-white border border-blue-200 rounded-xl p-5 shadow-md space-y-4 text-xs animate-in fade-in"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 font-bold text-slate-900">
            <span>Generate New Patient Invoice</span>
            <button onClick={() => setIsNewInvoiceOpen(false)} className="text-slate-400">✕</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Patient *</label>
              <select
                value={invPatientId}
                onChange={(e) => setInvPatientId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} · {p.chartNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Procedure Description *</label>
              <input
                type="text"
                value={invDesc}
                onChange={(e) => setInvDesc(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Total CAD Amount *</label>
              <input
                type="number"
                step="0.01"
                value={invAmount}
                onChange={(e) => setInvAmount(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 font-mono"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewInvoiceOpen(false)}
              className="px-3 py-1.5 border border-slate-200 rounded hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 text-white rounded font-semibold hover:bg-blue-700"
            >
              Create Invoice
            </button>
          </div>
        </form>
      )}

      {/* Main Split Ledger View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Invoices List with Filter */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 text-xs font-bold text-slate-900">
            <span>Invoices Ledger</span>
            <span className="text-slate-400 font-normal">{displayedInvoices.length} invoices</span>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
            {(['All', 'Paid', 'Pending', 'Partial', 'Overdue'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-2 py-1 rounded-md transition-colors ${
                  statusFilter === status
                    ? 'bg-blue-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="space-y-2 text-xs">
            {displayedInvoices.map((inv) => {
              const isSelected = activeInvoice?.id === inv.id;
              return (
                <div
                  key={inv.id}
                  onClick={() => setSelectedInvoiceId(inv.id)}
                  className={`p-3 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/70 border-blue-500 shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex justify-between font-semibold text-slate-900 mb-1">
                    <span className="font-mono">{inv.invoiceNumber}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        inv.status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inv.status === 'Overdue'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-medium">{inv.patientName}</div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-2 font-mono">
                    <span>Due: {inv.dueDate}</span>
                    <span className="font-bold text-slate-900">${inv.totalCad.toFixed(2)} CAD</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 2 Columns: Selected Invoice Details & Payment Simulator */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6 text-xs">
          {activeInvoice ? (
            <>
              {/* Invoice Detail Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold font-mono text-slate-900">
                      {activeInvoice.invoiceNumber}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        activeInvoice.status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {activeInvoice.status}
                    </span>
                  </div>
                  <div className="text-slate-500 text-xs mt-1">
                    Patient: <strong>{activeInvoice.patientName}</strong> · Issued: {activeInvoice.issueDate}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrintReceipt}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Invoice / Receipt</span>
                  </button>

                  {activeInvoice.balanceCad > 0 && (
                    <button
                      onClick={() => {
                        setPaymentAmount(activeInvoice.balanceCad);
                        setIsRecordPaymentOpen(true);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-xs"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Record Payment</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Record Payment Drawer / Form */}
              {isRecordPaymentOpen && (
                <form
                  onSubmit={handleRecordPaymentSubmit}
                  className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3 animate-in fade-in"
                >
                  <div className="flex items-center justify-between font-bold text-emerald-950 pb-2 border-b border-emerald-200">
                    <span>Record Payment for {activeInvoice.invoiceNumber}</span>
                    <button onClick={() => setIsRecordPaymentOpen(false)} className="text-slate-400">✕</button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Amount CAD *</label>
                      <input
                        type="number"
                        step="0.01"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(Number(e.target.value))}
                        max={activeInvoice.balanceCad}
                        className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 font-mono text-slate-800"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as any)}
                        className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                      >
                        <option value="Credit Card">Credit Card (Visa / Mastercard / Amex)</option>
                        <option value="Interac Debit">Interac Debit / e-Transfer</option>
                        <option value="Insurance Direct">CDAnet Insurance Direct Remittance</option>
                        <option value="Cash">Cash / Cheque</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Reference Notes</label>
                      <input
                        type="text"
                        value={paymentNotes}
                        onChange={(e) => setPaymentNotes(e.target.value)}
                        placeholder="Auth # or transaction reference"
                        className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-emerald-200">
                    <button
                      type="button"
                      onClick={() => setIsRecordPaymentOpen(false)}
                      className="px-3 py-1.5 border border-slate-200 rounded hover:bg-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-emerald-600 text-white rounded font-semibold hover:bg-emerald-700"
                    >
                      Confirm Payment Receipt
                    </button>
                  </div>
                </form>
              )}

              {/* Invoice Line Items Table */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3">Procedure Code</th>
                      <th className="py-2.5 px-3">Service Description</th>
                      <th className="py-2.5 px-3 text-right">Qty</th>
                      <th className="py-2.5 px-3 text-right">Unit CAD</th>
                      <th className="py-2.5 px-3 text-right">Tax (CAD)</th>
                      <th className="py-2.5 px-3 text-right">Total (CAD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeInvoice.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3 font-mono font-semibold">{item.procedureCode}</td>
                        <td className="py-2.5 px-3 text-slate-800 font-medium">{item.description}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{item.quantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono">${item.unitPriceCad.toFixed(2)}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-400">Exempt</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ${item.totalCad.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial Totals Breakdown */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200 font-mono text-xs gap-3">
                <div>
                  <span className="text-slate-500 block text-[11px]">Subtotal Billed:</span>
                  <span className="font-bold text-slate-800">${activeInvoice.subtotalCad.toFixed(2)} CAD</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Amount Collected:</span>
                  <span className="font-bold text-emerald-600">${activeInvoice.amountPaidCad.toFixed(2)} CAD</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Balance Remaining:</span>
                  <span className="text-base font-bold text-blue-700">
                    ${activeInvoice.balanceCad.toFixed(2)} CAD
                  </span>
                </div>
              </div>

              {/* Recorded Payment Transactions */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-xs">Payment & Remittance History</h4>
                {activeInvoice.payments.length === 0 ? (
                  <p className="text-slate-400 text-xs py-2">No payments recorded for this invoice yet.</p>
                ) : (
                  <div className="space-y-2">
                    {activeInvoice.payments.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900 flex items-center gap-2">
                            <span>{p.method}</span>
                            <span className="text-[10px] text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                              {p.receiptNumber}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Recorded on {p.date} by {p.recordedBy} · {p.referenceNotes}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-emerald-700 text-sm">
                          +${p.amountCad.toFixed(2)} CAD
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-slate-400">Select an invoice to inspect details.</div>
          )}
        </div>
      </div>
    </div>
  );
};
