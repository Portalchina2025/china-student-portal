import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { UniversityImportRow, ImportReport } from '@/utils/csvParser';

export function useUniversityImport() {
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);

  /**
   * Import universities with upsert logic
   * If university_id exists in DB - update, otherwise insert
   */
  const importUniversities = async (
    data: UniversityImportRow[]
  ): Promise<ImportReport> => {
    setIsImporting(true);
    setProgress(0);

    const results: { success: boolean; isUpdate: boolean; error?: string }[] = [];

    try {
      for (let i = 0; i < data.length; i++) {
        const row = data[i];

        try {
          let isUpdate = false;

          // Check if university exists by university_id
          if (row.university_id) {
            const { data: existing } = await supabase
              .from('universities')
              .select('id')
              .eq('university_id', row.university_id)
              .single();

            isUpdate = !!existing;
          }

          // Prepare data for upsert
          const universityData = {
            university_id: row.university_id || null,
            name_en: row.name_en,
            city: row.city || null,
            university_description: row.university_description || null,
            dormitory_description: row.dormitory_description || null,
            rooms: row.rooms || null,
            room_options: row.room_options || null,
          };

          // Upsert using university_id as conflict target
          const { error } = await supabase
            .from('universities')
            .upsert(universityData, {
              onConflict: 'university_id',
              ignoreDuplicates: false, // Update on conflict
            });

          if (error) {
            throw error;
          }

          results.push({ success: true, isUpdate });
        } catch (error: any) {
          results.push({
            success: false,
            isUpdate: false,
            error: `${row.name_en}: ${error.message}`,
          });
        }

        setProgress(((i + 1) / data.length) * 100);
      }
    } finally {
      setIsImporting(false);
      setProgress(0);
    }

    // Generate report
    const report: ImportReport = {
      total: data.length,
      inserted: results.filter(r => r.success && !r.isUpdate).length,
      updated: results.filter(r => r.success && r.isUpdate).length,
      failed: results.filter(r => !r.success).length,
      errors: results.filter(r => !r.success).map(r => r.error || 'Неизвестная ошибка'),
    };

    return report;
  };

  return {
    importUniversities,
    isImporting,
    progress,
  };
}
