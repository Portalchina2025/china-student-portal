/**
 * CSV/Excel parser utility for university import
 */

export interface UniversityImportRow {
  university_id?: string;
  name_en: string;
  city?: string;
  university_description?: string;
  dormitory_description?: string;
  rooms?: string;
  room_options?: string;
}

export interface ParseResult {
  data: UniversityImportRow[];
  errors: string[];
  warnings: string[];
}

/**
 * Parse CSV lines properly handling quoted fields with newlines and commas
 */
function parseCSVLines(text: string): string[][] {
  const rows: string[][] = [];
  let currentLine = '';
  let inQuotes = false;

  // First pass: split by newlines while respecting quotes
  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"') {
      inQuotes = !inQuotes;
      currentLine += char;
    } else if (char === '\n' && !inQuotes) {
      if (currentLine.trim()) {
        rows.push(parseCSVLine(currentLine));
      }
      currentLine = '';
    } else {
      currentLine += char;
    }
  }

  if (currentLine.trim()) {
    rows.push(parseCSVLine(currentLine));
  }

  return rows;
}

/**
 * Parse a single CSV line into fields, handling quoted values
 */
function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      // Handle escaped quotes ("")
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // Skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // End of field
      fields.push(current.trim().replace(/^"|"$/g, ''));
      current = '';
    } else {
      current += char;
    }
  }

  // Add last field
  fields.push(current.trim().replace(/^"|"$/g, ''));
  return fields;
}

/**
 * Parse CSV file to university data
 */
export async function parseCSV(file: File): Promise<ParseResult> {
  const text = await file.text();

  if (!text.trim()) {
    return { data: [], errors: ['Файл пустой'], warnings: [] };
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const data: UniversityImportRow[] = [];

  // Parse CSV properly (handle multiline fields)
  const rows = parseCSVLines(text);

  if (rows.length === 0) {
    return { data: [], errors: ['Файл пустой'], warnings: [] };
  }

  // Parse header
  const header = rows[0].map(h => h.trim().toLowerCase());

  // Validate required columns
  const hasNameEn = header.some(h =>
    h.includes('name_en') || h.includes('университет') || h.includes('name')
  );

  if (!hasNameEn) {
    errors.push('Обязательная колонка "name_en" не найдена');
    return { data: [], errors, warnings };
  }

  // Find column indexes - match exact or contains, prioritizing exact matches
  const columnMap: Record<string, number> = {};
  const mappings = [
    { names: ['university_id'], field: 'university_id' },
    { names: ['name_en'], field: 'name_en' },
    { names: ['city'], field: 'city' },
    { names: ['university_description'], field: 'university_description' },
    { names: ['dormitory_description'], field: 'dormitory_description' },
    { names: ['rooms'], field: 'rooms' },
    { names: ['room_options'], field: 'room_options' }
  ];

  // First pass: exact matches
  for (const mapping of mappings) {
    for (let i = 0; i < header.length; i++) {
      if (mapping.names.some(name => header[i] === name)) {
        columnMap[mapping.field] = i;
        break;
      }
    }
  }

  // Second pass: partial matches for any missing columns
  const alternateNames = [
    { names: ['id', 'код'], field: 'university_id' },
    { names: ['университет', 'name', 'название'], field: 'name_en' },
    { names: ['город'], field: 'city' },
    { names: ['о вузе', 'university', 'description'], field: 'university_description' },
    { names: ['общежитие', 'dormitory'], field: 'dormitory_description' },
    { names: ['типы комнат', 'комнаты'], field: 'rooms' },
    { names: ['опции комнат', 'опции'], field: 'room_options' }
  ];

  for (const mapping of alternateNames) {
    if (columnMap[mapping.field] !== undefined) continue; // Skip if already found
    for (let i = 0; i < header.length; i++) {
      if (mapping.names.some(name => header[i].includes(name))) {
        columnMap[mapping.field] = i;
        break;
      }
    }
  }

  // Parse data rows
  for (let i = 1; i < rows.length; i++) {
    const values = rows[i];

    try {
      const row: UniversityImportRow = {
        university_id: columnMap.university_id !== undefined ? values[columnMap.university_id]?.trim() : undefined,
        name_en: columnMap.name_en !== undefined ? values[columnMap.name_en]?.trim() : '',
        city: columnMap.city !== undefined ? values[columnMap.city]?.trim() : undefined,
        university_description: columnMap.university_description !== undefined ? values[columnMap.university_description]?.trim() : undefined,
        dormitory_description: columnMap.dormitory_description !== undefined ? values[columnMap.dormitory_description]?.trim() : undefined,
        rooms: columnMap.rooms !== undefined ? values[columnMap.rooms]?.trim() : undefined,
        room_options: columnMap.room_options !== undefined ? values[columnMap.room_options]?.trim() : undefined,
      };

      // Validate required fields
      if (!row.name_en || row.name_en.trim() === '') {
        warnings.push(`Строка ${i + 1}: Пропущена (нет названия университета)`);
        continue;
      }

      data.push(row);
    } catch (error) {
      errors.push(`Строка ${i + 1}: Ошибка парсинга - ${error}`);
    }
  }

  return { data, errors, warnings };
}

/**
 * Parse Excel file (using simple XLSX library)
 */
export async function parseExcel(file: File): Promise<ParseResult> {
  // For now, suggest converting to CSV
  // In future, can add xlsx library support
  return {
    data: [],
    errors: ['Excel файлы пока не поддерживаются. Пожалуйста, сохраните файл в формате CSV.'],
    warnings: []
  };
}

/**
 * Validate university data before import
 */
export function validateUniversityData(data: UniversityImportRow[]): ParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const validData: UniversityImportRow[] = [];

  const seenIds = new Set<string>();
  const seenNames = new Set<string>();

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const rowNum = i + 2; // +2 because of header and 0-index

    // Check for duplicate university_id
    if (row.university_id) {
      if (seenIds.has(row.university_id)) {
        warnings.push(`Строка ${rowNum}: Дубликат ID "${row.university_id}" (будет обновлен последний)`);
      }
      seenIds.add(row.university_id);
    }

    // Check for duplicate names
    if (seenNames.has(row.name_en)) {
      warnings.push(`Строка ${rowNum}: Дубликат названия "${row.name_en}"`);
    }
    seenNames.add(row.name_en);

    // Validate name length
    if (row.name_en.length > 500) {
      errors.push(`Строка ${rowNum}: Название слишком длинное (макс. 500 символов)`);
      continue;
    }

    validData.push(row);
  }

  return { data: validData, errors, warnings };
}

/**
 * Generate import report
 */
export interface ImportReport {
  total: number;
  inserted: number;
  updated: number;
  failed: number;
  errors: string[];
}

export function generateImportReport(
  total: number,
  results: { success: boolean; isUpdate: boolean; error?: string }[]
): ImportReport {
  const report: ImportReport = {
    total,
    inserted: 0,
    updated: 0,
    failed: 0,
    errors: []
  };

  for (const result of results) {
    if (result.success) {
      if (result.isUpdate) {
        report.updated++;
      } else {
        report.inserted++;
      }
    } else {
      report.failed++;
      if (result.error) {
        report.errors.push(result.error);
      }
    }
  }

  return report;
}
