-- Force all new odontogram writes through the validated, clinic-scoped RPC.
-- The RPC validates the FDI tooth, patient ownership, finding type and surfaces.
drop policy if exists "Clinical users can add dental chart entries"
  on public.dental_chart_entries;
