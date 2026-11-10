/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Book Appointment Modal
 */

import React, { useEffect, useState } from 'react';
import { X, Calendar, Clock, User, Stethoscope, MapPin, DollarSign } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';

export const BookAppointmentModal: React.FC = () => {
  const {
    isBookApptOpen,
    setIsBookApptOpen,
    patients,
    staffList,
    locations,
    selectedLocationId,
    createAppointment,
  } = useClinic();

  const defaultLoc = selectedLocationId === 'all' ? (locations[0]?.id || '') : selectedLocationId;

  const [patientId, setPatientId] = useState('');
  const [practitionerId, setPractitionerId] = useState('');
  const [locationId, setLocationId] = useState(defaultLoc);
  const [operatory, setOperatory] = useState('Op 1 - Restorative');
  const [serviceType, setServiceType] = useState('Composite Restoration (1 Surface)');
  const [procedureCode, setProcedureCode] = useState('23111');
  const [date, setDate] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [startTime, setStartTime] = useState('10:00');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [feeCad, setFeeCad] = useState(245.00);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!patientId && patients[0]) setPatientId(patients[0].id);
    if (!practitionerId && staffList[0]) setPractitionerId(staffList[0].id);
    if ((!locationId || locationId === 'loc-toronto') && locations[0]) setLocationId(locations[0].id);
  }, [patients, staffList, locations]);

  if (!isBookApptOpen) return null;

  const selectedPatient = patients.find((p) => p.id === patientId);
  const selectedPractitioner = staffList.find((s) => s.id === practitionerId);
  const activeLocationObj = locations.find((l) => l.id === locationId);

  // Common Canadian dental procedures catalogue
  const PROCEDURE_PRESETS: { code: string; title: string; fee: number; duration: number }[] = [
    { code: '01202', title: 'Recall Periodic Oral Exam', fee: 84.50, duration: 30 },
    { code: '01103', title: 'Complete Comprehensive Exam', fee: 145.00, duration: 45 },
    { code: '11111', title: 'Dental Scaling & Prophylaxis (2 units)', fee: 220.00, duration: 60 },
    { code: '23111', title: 'Composite Restoration (1 Surface)', fee: 245.00, duration: 45 },
    { code: '23112', title: 'Composite Restoration (2 Surfaces)', fee: 385.00, duration: 60 },
    { code: '27211', title: 'Monolithic Zirconia Crown Prep', fee: 1100.00, duration: 90 },
    { code: '33111', title: 'Anterior Root Canal Therapy', fee: 750.00, duration: 75 },
    { code: '01205', title: 'Emergency Specific Dental Exam', fee: 95.00, duration: 30 },
  ];

  const handleProcedurePresetChange = (code: string) => {
    const preset = PROCEDURE_PRESETS.find((p) => p.code === code);
    if (preset) {
      setProcedureCode(preset.code);
      setServiceType(preset.title);
      setFeeCad(preset.fee);
      setDurationMinutes(preset.duration);
    }
  };

  const calculateEndTime = (start: string, duration: number): string => {
    const [hours, minutes] = start.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + duration;
    const endHours = Math.floor(totalMinutes / 60) % 24;
    const endMins = totalMinutes % 60;
    return `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient || !activeLocationObj) { setFormError('Select a patient and clinic location first.'); return; }
    if (staffList.length > 0 && !selectedPractitioner) { setFormError('Select a practitioner.'); return; }
    setSaving(true); setFormError('');
    try {
    await createAppointment({
      patientId: selectedPatient.id,
      patientName: `${selectedPatient.firstName} ${selectedPatient.lastName}`,
      patientPhone: selectedPatient.phone,
      practitionerId: selectedPractitioner?.id || '',
      practitionerName: selectedPractitioner?.name || 'Unassigned',
      locationId,
      operatory,
      serviceType,
      procedureCode,
      date,
      startTime,
      endTime: calculateEndTime(startTime, durationMinutes),
      durationMinutes,
      status: 'Scheduled',
      feeCad,
      notes,
    });

    setIsBookApptOpen(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Appointment could not be saved.');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in zoom-in-95">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-900">Book Patient Appointment</h3>
            <p className="text-xs text-slate-500">
              Schedule operatory chair, practitioner, and procedure details.
            </p>
          </div>
          <button
            onClick={() => setIsBookApptOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Patient Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span>Select Patient</span>
            </label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              required
            >
              {patients.length === 0 && <option value="">No patients available</option>}
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} · Chart: {p.chartNumber} ({p.phone})
                </option>
              ))}
            </select>
          </div>

          {/* Location & Operatory */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>Clinic Location</span>
              </label>
              <select
                value={locationId}
                onChange={(e) => {
                  setLocationId(e.target.value);
                  const loc = locations.find((l) => l.id === e.target.value);
                  if (loc && loc.operatories.length > 0) {
                    setOperatory(loc.operatories[0]);
                  }
                }}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operatory / Chair
              </label>
              <select
                value={operatory}
                onChange={(e) => setOperatory(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
              >
                {(activeLocationObj?.operatories || ['Op 1', 'Op 2']).map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Practitioner & Service Preset */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-slate-500" />
                <span>Attending Practitioner</span>
              </label>
              <select
                value={practitionerId}
                onChange={(e) => setPractitionerId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
              >
                {staffList.length === 0 && <option value="">No clinic members available</option>}
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Canadian CDA Procedure Preset
              </label>
              <select
                value={procedureCode}
                onChange={(e) => handleProcedurePresetChange(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
              >
                {PROCEDURE_PRESETS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} - {p.title} (${p.fee} CAD)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Custom Service Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Service / Procedure Description
            </label>
            <input
              type="text"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
              required
            />
          </div>

          {/* Date, Time & Duration */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Date</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Start Time</span>
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Duration (Min)
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
              >
                <option value={15}>15 mins</option>
                <option value={30}>30 mins</option>
                <option value={45}>45 mins</option>
                <option value={60}>60 mins (1 hr)</option>
                <option value={90}>90 mins (1.5 hr)</option>
                <option value={120}>120 mins (2 hr)</option>
              </select>
            </div>
          </div>

          {/* Fee CAD & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                <span>Estimated CAD Fee</span>
              </label>
              <input
                type="number"
                step="0.01"
                value={feeCad}
                onChange={(e) => setFeeCad(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Clinical Notes / Instructions
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Needs topical gel first, cold sensitive"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800"
              />
            </div>
          </div>

          {formError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">{formError}</p>}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsBookApptOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || patients.length === 0 || locations.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
            >
              {saving ? 'Saving…' : 'Confirm Appointment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
