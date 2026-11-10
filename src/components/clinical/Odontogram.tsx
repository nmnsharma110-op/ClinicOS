/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Interactive Canadian Dental Odontogram (FDI & Universal notation)
 */

import React, { useState } from 'react';
import {
  ToothConditionType,
  ToothSurface,
  ToothRecord,
} from '../../types';
import { useClinic } from '../../context/ClinicContext';
import { Check, Info, ShieldAlert, Sparkles, Layers } from 'lucide-react';

interface OdontogramProps {
  patientId: string;
  readOnly?: boolean;
}

// FDI to Universal Tooth Number mapping for Adult teeth
const FDI_TO_UNIVERSAL_ADULT: Record<number, string> = {
  18: '1', 17: '2', 16: '3', 15: '4', 14: '5', 13: '6', 12: '7', 11: '8',
  21: '9', 22: '10', 23: '11', 24: '12', 25: '13', 26: '14', 27: '15', 28: '16',
  38: '17', 37: '18', 36: '19', 35: '20', 34: '21', 33: '22', 32: '23', 31: '24',
  41: '25', 42: '26', 43: '27', 44: '28', 45: '29', 46: '30', 47: '31', 48: '32',
};

// FDI to Universal Tooth Number mapping for Primary teeth
const FDI_TO_UNIVERSAL_PRIMARY: Record<number, string> = {
  55: 'A', 54: 'B', 53: 'C', 52: 'D', 51: 'E',
  61: 'F', 62: 'G', 63: 'H', 64: 'I', 65: 'J',
  75: 'K', 74: 'L', 73: 'M', 72: 'N', 71: 'O',
  81: 'P', 82: 'Q', 83: 'R', 84: 'S', 85: 'T',
};

// Tooth quadrant groupings
const ADULT_UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
const ADULT_UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
const ADULT_LOWER_LEFT = [38, 37, 36, 35, 34, 33, 32, 31];
const ADULT_LOWER_RIGHT = [41, 42, 43, 44, 45, 46, 47, 48];

const PRIMARY_UPPER_RIGHT = [55, 54, 53, 52, 51];
const PRIMARY_UPPER_LEFT = [61, 62, 63, 64, 65];
const PRIMARY_LOWER_LEFT = [75, 74, 73, 72, 71];
const PRIMARY_LOWER_RIGHT = [81, 82, 83, 84, 85];

export const Odontogram: React.FC<OdontogramProps> = ({ patientId, readOnly = false }) => {
  const { toothRecords, toothSystem, setToothSystem, updateToothCondition } = useClinic();
  const [selectedToothFdi, setSelectedToothFdi] = useState<number | null>(16);
  const [isPrimaryArch, setIsPrimaryArch] = useState(false);

  // Editor form state for selected tooth
  const [editCondition, setEditCondition] = useState<ToothConditionType>('decay');
  const [editSurfaces, setEditSurfaces] = useState<ToothSurface[]>(['occlusal', 'distal']);
  const [editMaterial, setEditMaterial] = useState<string>('Composite');
  const [editNotes, setEditNotes] = useState<string>('');

  const patientTeeth = toothRecords[patientId] || [];

  const getToothRecord = (fdiNumber: number): ToothRecord | undefined => {
    return patientTeeth.find((t) => t.toothNumberFdi === fdiNumber);
  };

  const formatToothNumber = (fdiNumber: number): string => {
    if (toothSystem === 'universal') {
      return isPrimaryArch
        ? FDI_TO_UNIVERSAL_PRIMARY[fdiNumber] || String(fdiNumber)
        : FDI_TO_UNIVERSAL_ADULT[fdiNumber] || String(fdiNumber);
    }
    return String(fdiNumber);
  };

  const getConditionColor = (condition?: ToothConditionType): string => {
    switch (condition) {
      case 'decay':
        return '#DC2626'; // Red
      case 'restoration':
        return '#2563EB'; // Blue
      case 'crown':
        return '#D97706'; // Amber / Gold
      case 'root_canal':
        return '#7C3AED'; // Purple
      case 'implant':
        return '#0D9488'; // Teal
      case 'missing':
        return '#94A3B8'; // Slate
      case 'impacted':
        return '#EA580C'; // Orange
      default:
        return '#F8FAFC'; // Clean ivory white
    }
  };

  const handleSelectTooth = (fdiNumber: number) => {
    setSelectedToothFdi(fdiNumber);
    const existing = getToothRecord(fdiNumber);
    if (existing) {
      setEditCondition(existing.condition);
      setEditSurfaces(existing.surfaces);
      setEditMaterial(existing.material || 'Composite');
      setEditNotes(existing.notes || '');
    } else {
      setEditCondition('healthy');
      setEditSurfaces([]);
      setEditMaterial('Composite');
      setEditNotes('');
    }
  };

  const handleApplyToothChanges = async () => {
    if (!selectedToothFdi) return;
    try {
      await updateToothCondition(
      patientId,
      selectedToothFdi,
      editCondition,
      editSurfaces,
      editMaterial,
      editNotes
      );
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'The dental chart could not be saved.');
    }
  };

  const toggleSurface = (surface: ToothSurface) => {
    setEditSurfaces((prev) =>
      prev.includes(surface) ? prev.filter((s) => s !== surface) : [...prev, surface]
    );
  };

  const renderToothVisual = (fdiNumber: number) => {
    const isSelected = selectedToothFdi === fdiNumber;
    const record = getToothRecord(fdiNumber);
    const condition = record?.condition || 'healthy';
    const hasSurface = (s: ToothSurface) => record?.surfaces.includes(s);
    const isMissing = condition === 'missing';
    const isImplant = condition === 'implant';
    const isCrown = condition === 'crown';

    const label = formatToothNumber(fdiNumber);

    return (
      <button
        type="button"
        key={fdiNumber}
        aria-label={`Tooth ${label} (FDI ${fdiNumber})`}
        aria-pressed={isSelected}
        onClick={() => handleSelectTooth(fdiNumber)}
        className={`flex flex-col items-center cursor-pointer border-0 bg-transparent transition-all p-1 rounded-md ${
          isSelected
            ? 'bg-blue-100/70 ring-2 ring-blue-600 scale-105 shadow-xs'
            : 'hover:bg-slate-100/80 hover:scale-102'
        }`}
      >
        <span className="text-[10px] font-mono font-bold text-slate-600 mb-0.5">
          {label}
        </span>

        {/* Anatomical 5-Surface Tooth SVG */}
        <div className="relative w-8 h-8">
          <svg viewBox="0 0 40 40" className="w-full h-full drop-shadow-xs">
            {/* Outer Tooth Boundary */}
            <circle cx="20" cy="20" r="18" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />

            {/* Buccal Surface (Top) */}
            <path
              d="M 6 6 L 20 14 L 34 6 A 18 18 0 0 0 6 6 Z"
              fill={hasSurface('buccal') ? getConditionColor(condition) : '#FFFFFF'}
              stroke="#CBD5E1"
              strokeWidth="1"
            />
            {/* Lingual Surface (Bottom) */}
            <path
              d="M 6 34 L 20 26 L 34 34 A 18 18 0 0 1 6 34 Z"
              fill={hasSurface('lingual') ? getConditionColor(condition) : '#FFFFFF'}
              stroke="#CBD5E1"
              strokeWidth="1"
            />
            {/* Mesial Surface (Left) */}
            <path
              d="M 6 6 L 14 20 L 6 34 A 18 18 0 0 1 6 6 Z"
              fill={hasSurface('mesial') ? getConditionColor(condition) : '#FFFFFF'}
              stroke="#CBD5E1"
              strokeWidth="1"
            />
            {/* Distal Surface (Right) */}
            <path
              d="M 34 6 L 26 20 L 34 34 A 18 18 0 0 0 34 6 Z"
              fill={hasSurface('distal') ? getConditionColor(condition) : '#FFFFFF'}
              stroke="#CBD5E1"
              strokeWidth="1"
            />
            {/* Center Occlusal / Incisal Surface */}
            <rect
              x="13"
              y="13"
              width="14"
              height="14"
              rx="2"
              fill={hasSurface('occlusal') || isCrown ? getConditionColor(condition) : '#FFFFFF'}
              stroke="#94A3B8"
              strokeWidth="1"
            />

            {/* Overlays for Missing or Implant */}
            {isMissing && (
              <line x1="4" y1="4" x2="36" y2="36" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            )}
            {isImplant && (
              <circle cx="20" cy="20" r="6" fill="#0D9488" stroke="#134E4A" strokeWidth="1.5" />
            )}
          </svg>
        </div>

        {/* Small condition kicker */}
        <span
          className="text-[9px] font-semibold mt-1 truncate max-w-[36px] text-center"
          style={{ color: getConditionColor(condition) === '#F8FAFC' ? '#64748B' : getConditionColor(condition) }}
        >
          {condition === 'healthy' ? '' : condition.substring(0, 4)}
        </span>
      </button>
    );
  };

  const selectedToothRecord = selectedToothFdi ? getToothRecord(selectedToothFdi) : undefined;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      {/* Odontogram Header & System Toggles */}
      <div className="flex flex-wrap items-center justify-between pb-4 mb-4 border-b border-slate-200 gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span>Interactive Odontogram Chart</span>
            <span className="text-[11px] font-normal text-slate-500">
              · Canadian Standard ISO 3950 & Universal
            </span>
          </h3>
          <p className="text-xs text-slate-500">
            Click any tooth to examine surfaces, pathology, or assign restorative procedures.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Adult / Primary Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium">
            <button
              onClick={() => setIsPrimaryArch(false)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                !isPrimaryArch ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Permanent (32)
            </button>
            <button
              onClick={() => setIsPrimaryArch(true)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                isPrimaryArch ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Primary / Deciduous (20)
            </button>
          </div>

          {/* FDI vs Universal Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium">
            <button
              onClick={() => setToothSystem('fdi')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                toothSystem === 'fdi' ? 'bg-blue-600 text-white shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              FDI (11-48)
            </button>
            <button
              onClick={() => setToothSystem('universal')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                toothSystem === 'universal' ? 'bg-blue-600 text-white shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Universal (1-32)
            </button>
          </div>
        </div>
      </div>

      {/* Main Arch Layout: Maxillary & Mandibular */}
      <div className="bg-slate-50/60 rounded-xl p-4 border border-slate-200/80 mb-5">
        {/* Upper Arch (Maxilla) */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 px-2">
            <span>Patient Right (Upper Maxillary)</span>
            <span className="text-blue-600 font-bold">Maxilla Midline</span>
            <span>Patient Left</span>
          </div>

          <div className="flex items-center justify-center gap-1 sm:gap-2">
            {/* Upper Right Quadrant */}
            <div className="flex items-center gap-0.5 sm:gap-1 border-r border-dashed border-slate-300 pr-2">
              {(isPrimaryArch ? PRIMARY_UPPER_RIGHT : ADULT_UPPER_RIGHT).map((fdi) =>
                renderToothVisual(fdi)
              )}
            </div>

            {/* Upper Left Quadrant */}
            <div className="flex items-center gap-0.5 sm:gap-1 pl-2">
              {(isPrimaryArch ? PRIMARY_UPPER_LEFT : ADULT_UPPER_LEFT).map((fdi) =>
                renderToothVisual(fdi)
              )}
            </div>
          </div>
        </div>

        {/* Arch Separator / Occlusal Plane */}
        <div className="relative my-3">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-300" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-semibold text-slate-400 bg-slate-50 px-3 w-fit mx-auto">
            Occlusal Biting Plane
          </div>
        </div>

        {/* Lower Arch (Mandible) */}
        <div>
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            {/* Lower Right Quadrant */}
            <div className="flex items-center gap-0.5 sm:gap-1 border-r border-dashed border-slate-300 pr-2">
              {(isPrimaryArch ? PRIMARY_LOWER_RIGHT : ADULT_LOWER_RIGHT).map((fdi) =>
                renderToothVisual(fdi)
              )}
            </div>

            {/* Lower Left Quadrant */}
            <div className="flex items-center gap-0.5 sm:gap-1 pl-2">
              {(isPrimaryArch ? PRIMARY_LOWER_LEFT : ADULT_LOWER_LEFT).map((fdi) =>
                renderToothVisual(fdi)
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-2 px-2">
            <span>Patient Right (Lower Mandibular)</span>
            <span className="text-blue-600 font-bold">Mandible Midline</span>
            <span>Patient Left</span>
          </div>
        </div>
      </div>

      {/* Legend & Active Tooth Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2">
        {/* Odontogram Clinical Legend */}
        <div className="lg:col-span-1 bg-white border border-slate-200 rounded-lg p-3 text-xs">
          <h4 className="font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>Pathology & Restorative Legend</span>
          </h4>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-red-600 shrink-0" />
              <span className="text-slate-700">Decay / Caries</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-blue-600 shrink-0" />
              <span className="text-slate-700">Restoration (Filling)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-amber-500 shrink-0" />
              <span className="text-slate-700">Crown / Prosthetic</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-purple-600 shrink-0" />
              <span className="text-slate-700">Root Canal (Endo)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-teal-600 shrink-0" />
              <span className="text-slate-700">Implant Fixture</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-slate-400 shrink-0" />
              <span className="text-slate-700">Missing / Extracted</span>
            </div>
          </div>
        </div>

        {/* Selected Tooth Inspector / Modification Suite */}
        <div className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
          {selectedToothFdi ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm">
                    Selected: Tooth #{formatToothNumber(selectedToothFdi)}
                  </span>
                  <span className="text-slate-500 text-[11px]">
                    (FDI {selectedToothFdi} · Univ {FDI_TO_UNIVERSAL_ADULT[selectedToothFdi] || selectedToothFdi})
                  </span>
                </div>
                {selectedToothRecord && (
                  <span className="text-[11px] font-semibold text-slate-700">
                    Current: <span className="uppercase text-blue-600">{selectedToothRecord.condition}</span>
                  </span>
                )}
              </div>

              {!readOnly ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Condition Selector */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Diagnostic Condition
                      </label>
                      <select
                        value={editCondition}
                        onChange={(e) => setEditCondition(e.target.value as ToothConditionType)}
                        className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-800"
                      >
                        <option value="healthy">Healthy / Intact</option>
                        <option value="decay">Decay / Active Caries</option>
                        <option value="restoration">Existing Restoration</option>
                        <option value="crown">Full Coverage Crown</option>
                        <option value="root_canal">Root Canal Treated</option>
                        <option value="implant">Endosteal Implant</option>
                        <option value="missing">Missing / Extracted</option>
                        <option value="impacted">Impacted Tooth</option>
                      </select>
                    </div>

                    {/* Material Selector */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Material / Restoration Type
                      </label>
                      <select
                        value={editMaterial}
                        onChange={(e) => setEditMaterial(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-800"
                      >
                        <option value="Composite">Direct Bonded Composite</option>
                        <option value="Amalgam">Dental Amalgam</option>
                        <option value="Zirconia">Monolithic Zirconia</option>
                        <option value="Ceramic">Lithium Disilicate (E-Max)</option>
                        <option value="Gold">Cast Gold Alloy</option>
                        <option value="Titanium">Titanium Fixture</option>
                      </select>
                    </div>
                  </div>

                  {/* Surface Selectors */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      Affected Anatomical Surfaces
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(['occlusal', 'mesial', 'distal', 'buccal', 'lingual'] as ToothSurface[]).map(
                        (surface) => (
                          <button
                            key={surface}
                            type="button"
                            aria-pressed={editSurfaces.includes(surface)}
                            onClick={() => toggleSurface(surface)}
                            className={`px-2.5 py-1 text-xs rounded-md font-medium capitalize border transition-all ${
                              editSurfaces.includes(surface)
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {surface}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Notes & Apply Button */}
                  <div className="flex items-center gap-3 pt-1">
                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Clinical notes (e.g., recurrent margin defect, cold sensitive)..."
                      className="flex-1 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400"
                    />
                    <button
                      onClick={handleApplyToothChanges}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors shrink-0 flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Update Chart
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-slate-600 text-xs">
                  {selectedToothRecord?.notes || 'No active pathology recorded for this tooth.'}
                </div>
              )}
            </div>
          ) : (
            <div className="text-slate-500 text-xs py-4 text-center">
              Select a tooth from the upper or lower arch to inspect surfaces and treatment history.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
