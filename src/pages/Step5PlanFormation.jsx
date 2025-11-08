import React, { useEffect, useState } from 'react';
import { Plus, Trash2, RefreshCw } from 'lucide-react';
import { useFormContext } from '../context/FormContext';
import { useLanguage } from '../context/LanguageContext';
import { getAllFormations, getAllIntervenants } from '../services/supabaseService';

const ABBK_COLORS = {
  red: '#E63946',
  darkred: '#C1121F',
  black: '#1A1A1A'
};

export default function Step5PlanFormation() {
  const { t } = useLanguage();
  const { formData: ctxFormData } = useFormContext(); // if your FormContext exposes other helpers you can import them too

  // fetched lists from Supabase
  const [formationsList, setFormationsList] = useState([]);
  const [intervenantsList, setIntervenantsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // local working copy of form data (keeps this component autonomous but syncs on mount with context)
  const [formData, setFormData] = useState({
    selectedFormations: [], // array of formation IDs
    formationsData: {},     // keyed by formation ID { formationName, schedule: [...] }
    clientName: '',
    location: '',
    intervenant: '',
    interventionDate: '' // YYYY-MM-DD
  });

  const [planData, setPlanData] = useState({
    formations: [], // rows: { formationName, formateur, nombreJours, dureeFormation, lieuFormation, dateDebut, dateFin, heuresFormation, details }
    notes:
      "Le planning est fixé, aucun changement à prévoir.\nToutes les dates sont fixées en fonction de la disponibilité de :\nLa fiche de présence est obligatoire et doit être signée par le formateur ainsi que par . N'oubliez pas de prendre des photos, après avoir obtenu les autorisations nécessaires.",
    contactNote: 'Notre contact à :',
    dateSignature: ''
  });

  // ---------- Fetch formations & intervenants from Supabase ----------
  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        setLoading(true);

        const [fData, iData] = await Promise.all([getAllFormations(), getAllIntervenants()]);

        if (!mounted) return;

        // Normalize formations: expect { formation_id, name, formation_ref, software, is_custom, schedule }
        const normalizedFormations = (fData || []).map((f) => ({
          id: f.formation_id ?? f.id,
          name: f.name ?? f.formationName ?? '',
          formation_ref: f.formation_ref ?? f.formationRef ?? '',
          software: f.software ?? '',
          is_custom: !!f.is_custom,
          raw: f
        }));

        // Normalize intervenants: expect { id, name } or similar
        const normalizedIntervenants = (iData || []).map((i) => ({
          id: i.id ?? i.intervenant_id ?? i.intervenantId,
          name: i.name ?? i.full_name ?? i.fullName ?? ''
        }));

        setFormationsList(normalizedFormations);
        setIntervenantsList(normalizedIntervenants);

        // If context form data exists, initialize local state from it, otherwise try to prefill some sensible defaults
        if (ctxFormData && Object.keys(ctxFormData).length > 0) {
          // prefer using context values if provided
          setFormData((prev) => ({
            ...prev,
            selectedFormations: ctxFormData.selectedFormations || prev.selectedFormations,
            formationsData: ctxFormData.formationsData || prev.formationsData,
            clientName: ctxFormData.clientName || prev.clientName,
            location: ctxFormData.location || prev.location,
            intervenant: ctxFormData.intervenant || prev.intervenant,
            interventionDate: ctxFormData.interventionDate || prev.interventionDate || new Date().toISOString().split('T')[0]
          }));
        } else {
          // no context: automatic lightweight prefill
          const firstTwo = normalizedFormations.slice(0, 2);
          const defaultSelected = firstTwo.map((f) => f.id);
          const defaultFormationsData = firstTwo.reduce((acc, f) => {
            acc[f.id] = {
              formationName: f.name,
              formationRef: f.formation_ref,
              schedule: [
                { day: 'J1', intervenant: normalizedIntervenants[0]?.name ?? '', theoryHours: '6', practiceHours: '2' },
                { day: 'J2', intervenant: normalizedIntervenants[0]?.name ?? '', theoryHours: '5', practiceHours: '3' }
              ]
            };
            return acc;
          }, {});

          setFormData((prev) => ({
            ...prev,
            selectedFormations: defaultSelected,
            formationsData: defaultFormationsData,
            clientName: prev.clientName || 'ACME Corp',
            location: prev.location || 'Tunis',
            intervenant: normalizedIntervenants[0]?.name ?? '',
            interventionDate: prev.interventionDate || new Date().toISOString().split('T')[0]
          }));
        }
      } catch (err) {
        console.error('Error fetching formations/intervenants:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctxFormData]);

  // ---------- Helper: update local formData safely ----------
  const updateFormData = (patch) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  };

  // ---------- Auto-generate plan rows from selectedFormations + schedule ----------
  const autoGeneratePlanRows = () => {
    const rows = [];
    // Parse start date (defaults to today or stored intervention date)
    const startDateStr = formData.interventionDate || new Date().toISOString().split('T')[0];
    let globalCursor = new Date(startDateStr);

    // For each selected formation build consecutive blocks of same intervenant days
    formData.selectedFormations.forEach((formationId) => {
      const formationData = formData.formationsData?.[formationId];
      if (!formationData || !formationData.schedule) return;

      const schedule = formationData.schedule;
      let i = 0;
      while (i < schedule.length) {
        const currentIntervenant = schedule[i].intervenant || '';
        let consecutiveDays = 1;
        let totalTheory = parseFloat(schedule[i].theoryHours) || 0;
        let totalPractice = parseFloat(schedule[i].practiceHours) || 0;

        // Count how many next consecutive days have the same intervenant
        while (i + consecutiveDays < schedule.length && schedule[i + consecutiveDays].intervenant === currentIntervenant) {
          totalTheory += parseFloat(schedule[i + consecutiveDays].theoryHours) || 0;
          totalPractice += parseFloat(schedule[i + consecutiveDays].practiceHours) || 0;
          consecutiveDays++;
        }

        const totalHours = totalTheory + totalPractice;

        const dateDebut = new Date(globalCursor);
        const dateFin = new Date(globalCursor);
        // dateFin is inclusive end date; if you want inclusive use consecutiveDays 
        dateFin.setDate(dateFin.getDate() + consecutiveDays );

        rows.push({
          formationName: formationData.formationName || '',
          formateur: currentIntervenant || '',
          nombreJours: consecutiveDays.toString(),
          dureeFormation: `${totalHours}h`,
          lieuFormation: formData.location || '',
          dateDebut: dateDebut.toISOString().split('T')[0],
          dateFin: dateFin.toISOString().split('T')[0],
          heuresFormation: '9h - 17h',
          details: `${totalTheory}h théorie, ${totalPractice}h pratique`
        });

        // advance global cursor by consecutiveDays
        globalCursor.setDate(globalCursor.getDate() + consecutiveDays);
        i += consecutiveDays;
      }
    });

    setPlanData((prev) => ({ ...prev, formations: rows }));
  };

  // generate the plan when initial data loads or when selectedFormations/formationsData/interventionDate changes
  useEffect(() => {
    if (!loading) {
      // regenerate automatically
      autoGeneratePlanRows();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, formData.selectedFormations, formData.formationsData, formData.interventionDate]);

  // ---------- Row operations ----------
  const addFormationRow = () => {
    setPlanData((prev) => ({
      ...prev,
      formations: [
        ...prev.formations,
        {
          formationName: '',
          formateur: '',
          nombreJours: '',
          dureeFormation: '',
          lieuFormation: formData.location || '',
          dateDebut: '',
          dateFin: '',
          heuresFormation: '9h - 17h',
          details: ''
        }
      ]
    }));
  };

  const removeFormationRow = (index) => {
    if (planData.formations.length <= 1) return;
    setPlanData((prev) => ({
      ...prev,
      formations: prev.formations.filter((_, i) => i !== index)
    }));
  };

  const updatePlanRow = (index, field, value) => {
    const newRows = [...planData.formations];
    newRows[index] = { ...newRows[index], [field]: value };

    // Auto-calc dateFin if dateDebut or nombreJours changed
    if (field === 'dateDebut' || field === 'nombreJours') {
      const nb = parseInt(newRows[index].nombreJours, 10) || 0;
      if (newRows[index].dateDebut && nb > 0) {
        const start = new Date(newRows[index].dateDebut);
        const end = new Date(start);
        end.setDate(end.getDate() + nb); // inclusive
        newRows[index].dateFin = end.toISOString().split('T')[0];
        newRows[index].dureeFormation = `${nb * 8}h`; // crude example: 8h / day
      }
    }

    setPlanData((prev) => ({ ...prev, formations: newRows }));
  };

  // ---------- Utility: map formation name -> formation id (if needed) ----------
  const findFormationByName = (name) => formationsList.find((f) => f.name === name || f.id === name);
  const findIntervenantByName = (name) => intervenantsList.find((i) => i.name === name || i.id === name);

  // ---------- UI: loading state ----------
  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div
          className="animate-spin rounded-full h-12 w-12 border-b-2"
          style={{ borderColor: ABBK_COLORS.red }}
        />
      </div>
    );
  }

  // ---------- Render ----------
  return (
    <div className="max-w-[95%] mx-auto">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 transition-colors duration-300">
        <div
          className="text-white p-6 rounded-lg mb-8 -mx-8 -mt-8"
          style={{ background: `linear-gradient(135deg, ${ABBK_COLORS.red} 0%, ${ABBK_COLORS.darkred} 100%)` }}
        >
          <h2 className="text-2xl font-bold text-center">{t('step5.title') || 'FICHE PLAN DE FORMATION'}</h2>
          <p className="text-center text-sm mt-2 opacity-90">{t('step5.subtitle') || 'Step 5 of 7'}</p>
        </div>

        {/* Client Info Summary */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-700 rounded-lg p-4 mb-6 transition-colors duration-300">
          <h3 className="text-sm font-bold mb-3 text-gray-800 dark:text-white">{t('step5.clientSummary') || 'Client Summary'}</h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <label className="font-semibold text-gray-700 dark:text-gray-300">Client:</label>
              <div className="ml-2 text-gray-900 dark:text-white">{formData.clientName || '—'}</div>
            </div>
            <div>
              <label className="font-semibold text-gray-700 dark:text-gray-300">Location:</label>
              <div className="ml-2 text-gray-900 dark:text-white">{formData.location || '—'}</div>
            </div>
            
          </div>
        </div>

        {/* Formations Table */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-800 dark:text-white">{t('step5.formationsPlanning') || 'Formations Planning'}</h3>

            <div className="flex gap-2">
              <button
                onClick={autoGeneratePlanRows}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition shadow-md"
                title={t('step5.autoGenerateTip') || 'Regenerate from schedule data'}
              >
                <RefreshCw size={18} />
                {t('step5.autoGenerate') || 'Auto-Generate'}
              </button>

              <button
                onClick={addFormationRow}
                className="flex items-center gap-2 px-4 py-2 text-white rounded-lg hover:shadow-md font-medium transition"
                style={{ backgroundColor: ABBK_COLORS.red }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = ABBK_COLORS.darkred)}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = ABBK_COLORS.red)}
              >
                <Plus size={18} />
                {t('step5.addRow') || 'Add Row'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border-2 border-gray-800 dark:border-gray-600 rounded-lg shadow-lg">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-200 dark:bg-gray-700 border-b-2 border-gray-800 dark:border-gray-600">
                  <th className="border-r-2 border-gray-800 dark:border-gray-600 p-3 text-left font-bold text-gray-900 dark:text-white" style={{ minWidth: '200px' }}>
                    {t('step5.formation') || 'Formation'}
                  </th>
                  <th className="border-r-2 border-gray-800 dark:border-gray-600 p-3 text-left font-bold text-gray-900 dark:text-white" style={{ minWidth: '150px' }}>
                    {t('step5.intervenant') || 'Intervenant'}
                  </th>
                  <th className="border-r-2 border-gray-800 dark:border-gray-600 p-3 text-left font-bold text-gray-900 dark:text-white" style={{ minWidth: '120px' }}>
                    {t('step5.nombreJours') || 'Nombre de jours'}
                  </th>
                  <th className="border-r-2 border-gray-800 dark:border-gray-600 p-3 text-left font-bold text-gray-900 dark:text-white" style={{ minWidth: '130px' }}>
                    {t('step5.dateDebut') || 'Date début'}
                  </th>
                  <th className="border-r-2 border-gray-800 dark:border-gray-600 p-3 text-left font-bold text-gray-900 dark:text-white" style={{ minWidth: '130px' }}>
                    {t('step5.dateFin') || 'Date fin'}
                  </th>
                  <th className="border-r-2 border-gray-800 dark:border-gray-600 p-3 text-left font-bold text-gray-900 dark:text-white" style={{ minWidth: '120px' }}>
                    {t('step5.heures') || 'Heures'}
                  </th>
                  <th className="border-r-2 border-gray-800 dark:border-gray-600 p-3 text-left font-bold text-gray-900 dark:text-white" style={{ minWidth: '180px' }}>
                    {t('step5.details') || 'Détails'}
                  </th>
                  <th className="p-3 w-16"></th>
                </tr>
              </thead>

              <tbody>
                {planData.formations.map((row, idx) => (
                  <tr key={idx} className="border-b-2 border-gray-800 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="border-r-2 border-gray-800 dark:border-gray-600 p-2">
                      <select
                        value={row.formationName}
                        onChange={(e) => {
                          const newName = e.target.value;
                          updatePlanRow(idx, 'formationName', newName);

                          // If user picks a formation name that exists in fetched formations, try to auto-fill schedule from that formation
                          const match = findFormationByName(newName);
                          if (match) {
                            const raw = match.raw || {};
                            // If raw has schedule saved, use it. Otherwise try to set formationRef if available.
                            const scheduleFromRaw = raw.schedule ?? raw.timeline ?? null;
                            if (scheduleFromRaw && Array.isArray(scheduleFromRaw) && scheduleFromRaw.length > 0) {
                              // convert raw schedule items to expected shape if necessary
                              const normalizedSchedule = scheduleFromRaw.map((d, i) => ({
                                day: d.day ?? `J${i + 1}`,
                                intervenant: d.intervenant ?? d.formateur ?? '',
                                theoryHours: d.theoryHours ?? d.theory ?? (d.hours ? String(d.hours) : ''),
                                practiceHours: d.practiceHours ?? d.practice ?? ''
                              }));

                              // find which formationId corresponds and store in formData.formationsData
                              const formationId = match.id;
                              setFormData((prev) => ({
                                ...prev,
                                formationsData: {
                                  ...prev.formationsData,
                                  [formationId]: {
                                    formationName: match.name,
                                    schedule: normalizedSchedule
                                  }
                                },
                                // optionally add to selectedFormations if not already present
                                selectedFormations: prev.selectedFormations.includes(formationId) ? prev.selectedFormations : [...prev.selectedFormations, formationId]
                              }));
                            }
                          }
                        }}
                        className="w-full px-3 py-2 text-sm border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors duration-300"
                      >
                        <option value="">{t('step5.selectFormation') || 'Select Formation'}</option>
                        {formationsList.map((f) => (
                          <option key={f.id} value={f.name}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="border-r-2 border-gray-800 dark:border-gray-600 p-2">
                      <select
                        value={row.formateur}
                        onChange={(e) => updatePlanRow(idx, 'formateur', e.target.value)}
                        className="w-full px-3 py-2 text-sm border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors duration-300"
                      >
                        <option value="">{t('step5.selectIntervenant') || 'Select Intervenant'}</option>
                        {intervenantsList.map((intv) => (
                          <option key={intv.id} value={intv.name}>
                            {intv.name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="border-r-2 border-gray-800 dark:border-gray-600 p-2">
                      <input
                        type="number"
                        min="1"
                        value={row.nombreJours}
                        onChange={(e) => updatePlanRow(idx, 'nombreJours', e.target.value)}
                        className="w-full px-3 py-2 text-sm border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-center transition-colors duration-300"
                        placeholder="3"
                      />
                    </td>

                    <td className="border-r-2 border-gray-800 dark:border-gray-600 p-2">
                      <input
                        type="date"
                        value={row.dateDebut}
                        onChange={(e) => updatePlanRow(idx, 'dateDebut', e.target.value)}
                        className="w-full px-3 py-2 text-sm border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors duration-300"
                      />
                    </td>

                    <td className="border-r-2 border-gray-800 dark:border-gray-600 p-2">
                      <input
                        type="date"
                        value={row.dateFin}
                        onChange={(e) => updatePlanRow(idx, 'dateFin', e.target.value)}
                        className="w-full px-3 py-2 text-sm border-2 border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors duration-300"
                        readOnly
                        title={t('step5.dateFinAuto') || 'Auto-calculated from date début + nombre de jours'}
                      />
                    </td>

                    <td className="border-r-2 border-gray-800 dark:border-gray-600 p-2">
                      <input
                        type="text"
                        value={row.heuresFormation}
                        onChange={(e) => updatePlanRow(idx, 'heuresFormation', e.target.value)}
                        className="w-full px-3 py-2 text-sm border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-center transition-colors duration-300"
                        placeholder="9h - 17h"
                      />
                    </td>

                    <td className="border-r-2 border-gray-800 dark:border-gray-600 p-2">
                      <input
                        type="text"
                        value={row.details}
                        onChange={(e) => updatePlanRow(idx, 'details', e.target.value)}
                        className="w-full px-3 py-2 text-sm border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors duration-300"
                        placeholder={t('step5.detailsPlaceholder') || 'Details'}
                      />
                    </td>

                    <td className="p-2">
                      {planData.formations.length > 1 && (
                        <button
                          onClick={() => removeFormationRow(idx)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Notes Section */}
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">{t('step5.notes') || 'Note :'}</h3>
          <textarea
            value={planData.notes}
            onChange={(e) => setPlanData((prev) => ({ ...prev, notes: e.target.value }))}
            rows="6"
            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors duration-300"
            placeholder={t('step5.notesPlaceholder') || 'Enter notes here...'}
          />
        </div>

        {/* Contact Note */}
        <div className="mb-8">
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            {t('step5.contactNote') || 'Contact Note:'}
          </label>
          <input
            type="text"
            value={planData.contactNote}
            onChange={(e) => setPlanData((prev) => ({ ...prev, contactNote: e.target.value }))}
            className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors duration-300"
            placeholder={t('step5.contactNotePlaceholder') || 'Notre contact à :'}
          />
        </div>

        {/* Date and Signatures */}
        <div className="grid grid-cols-2 gap-8 pt-6 border-t-2 border-gray-300 dark:border-gray-600">
          <div>
            <label className="block text-sm font-bold text-gray-800 dark:text-white mb-3">
              {t('step5.dateLe') || 'Date Le :'}
            </label>
            <input
              type="date"
              value={planData.dateSignature}
              onChange={(e) => setPlanData((prev) => ({ ...prev, dateSignature: e.target.value }))}
              className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors duration-300"
            />
            <div className="mt-8 pt-4 border-t-2 border-gray-300 dark:border-gray-600">
              <p className="text-sm font-bold text-gray-800 dark:text-white mb-3">{t('step5.signatureLabel') || 'Signature'}</p>
              <div className="h-24 border-2 border-dashed border-gray-400 dark:border-gray-500 rounded-lg bg-gray-50 dark:bg-gray-700/30" />
            </div>
          </div>

          <div>
            <div className="mt-14 pt-4 border-t-2 border-gray-300 dark:border-gray-600">
              <p className="text-sm font-bold text-gray-800 dark:text-white mb-3">{t('step5.signatureABBK') || 'Signature ABBK PHYSICSWORKS'}</p>
              <div className="h-24 border-2 border-dashed border-gray-400 dark:border-gray-500 rounded-lg bg-gray-50 dark:bg-gray-700/30" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
