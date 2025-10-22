import { useState, ReactNode, useLayoutEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, ChevronUp, ChevronDown } from "lucide-react";

export interface Column<T> {
  key: string;
  label: string;
  width: string; // для grid-template-columns (например "2.5fr" или "150px")
  sortable?: boolean;
  render: (item: T) => ReactNode;
  sortFn?: (a: T, b: T) => number; // Кастомная функция сортировки
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (item: T) => void;
  searchPlaceholder?: string;
  searchFn: (item: T, query: string) => boolean;
  emptyMessage?: string;
  emptyDescription?: string;
  loading?: boolean;
  customActions?: ReactNode; // Дополнительные действия слева от поиска
  height?: string; // Высота таблицы (по умолчанию "calc(100vh - 240px)")
  getRowKey: (item: T) => string; // Функция для получения уникального ключа строки
}

export function DataTable<T>({
  data,
  columns,
  onRowClick,
  searchPlaceholder = "Поиск...",
  searchFn,
  emptyMessage = "Записи не найдены",
  emptyDescription = "Попробуйте изменить фильтры",
  loading = false,
  customActions,
  height = "calc(100vh - 240px)",
  getRowKey,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Фильтрация по поисковому запросу
  const filteredData = data.filter((item) => searchFn(item, searchQuery));

  // Сортировка
  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortBy) return 0;

    const column = columns.find((col) => col.key === sortBy);
    if (!column?.sortFn) return 0;

    const compareResult = column.sortFn(a, b);
    return sortOrder === "asc" ? compareResult : -compareResult;
  });

  const handleSortClick = (columnKey: string) => {
    if (sortBy === columnKey) {
      if (sortOrder === "asc") {
        setSortOrder("desc");
      } else {
        // Третий клик - сбрасываем сортировку
        setSortBy(null);
        setSortOrder("asc");
      }
    } else {
      setSortBy(columnKey);
      setSortOrder("asc");
    }
  };

  // Генерируем grid-template-columns из ширин колонок (по умолчанию)
  const defaultGridTemplateColumns = columns.map((col) => col.width).join(" ");

  // Вычисленные по фактическому контенту ширины колонок (px), общий для шапки и строк
  const [computedGridTemplateColumns, setComputedGridTemplateColumns] = useState<string | null>(null);

  // refs для измерений
  const headerGridRef = useRef<HTMLDivElement | null>(null);
  const rowGridRefs = useRef<Array<HTMLDivElement | null>>([]);

  useLayoutEffect(() => {
    if (columns.length === 0) return;

    const columnMaxWidths: number[] = new Array(columns.length).fill(0);

    // меряем шапку (по внутреннему измерителю .dt-measure, если есть)
    const headerEl = headerGridRef.current;
    if (headerEl) {
      const headerCells = Array.from(headerEl.children) as HTMLElement[];
      for (let i = 0; i < Math.min(columns.length, headerCells.length); i += 1) {
        const measureEl = (headerCells[i].querySelector('.dt-measure') as HTMLElement) || headerCells[i];
        columnMaxWidths[i] = Math.max(columnMaxWidths[i], Math.ceil(measureEl.getBoundingClientRect().width));
      }
    }

    // меряем строки (ограничимся первыми 50 для производительности)
    const limit = Math.min(rowGridRefs.current.length, 50);
    for (let r = 0; r < limit; r += 1) {
      const rowEl = rowGridRefs.current[r];
      if (!rowEl) continue;
      const rowCells = Array.from(rowEl.children) as HTMLElement[];
      for (let c = 0; c < Math.min(columns.length, rowCells.length); c += 1) {
        const measureEl = (rowCells[c].querySelector('.dt-measure') as HTMLElement) || rowCells[c];
        columnMaxWidths[c] = Math.max(columnMaxWidths[c], Math.ceil(measureEl.getBoundingClientRect().width));
      }
    }

    // формируем шаблон колонок в точных пикселях — плотная укладка без растягивания
    if (columnMaxWidths.some((w) => w > 0)) {
      // какие колонки считаем гибкими
      const flexible = columns.map((col) => {
        const cfg = (col?.width || '').trim().toLowerCase();
        return (
          cfg === '' ||
          cfg === 'auto' ||
          cfg.includes('1fr') ||
          cfg.includes('fr') ||
          cfg.startsWith('minmax(')
        );
      });
      const hasFlexible = flexible.some(Boolean);

      const template = columnMaxWidths
        .map((w, idx) => {
          const cfg = (columns[idx]?.width || '').trim().toLowerCase();
          if (/^\d+(px)?$/.test(cfg) || cfg.endsWith('%')) {
            return cfg;
          }
          const min = Math.max(40, w);
          if (flexible[idx] || (!hasFlexible && idx === columnMaxWidths.length - 1)) {
            return `minmax(${min}px, 1fr)`;
          }
          return `${min}px`;
        })
        .join(' ');
      setComputedGridTemplateColumns(template);
    }
  }, [columns, sortedData.length]);

  const gridTemplateColumns = computedGridTemplateColumns ?? defaultGridTemplateColumns;

  return (
    <div className="flex flex-col gap-6">
      {/* Поиск и действия */}
      <div className="flex gap-4">
        {customActions}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white"
          />
        </div>
      </div>

      {/* Таблица */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Загрузка...</div>
        </div>
      ) : (
        <div
          className="border rounded-lg overflow-hidden flex flex-col"
          style={{ height, gap: 0 }}
        >
          {/* Заголовки колонок */}
          {sortedData.length > 0 && (
            <div className="mx-2">
              <div
                className="grid gap-4 px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider border-b bg-background items-center"
                style={{ gridTemplateColumns, flexShrink: 0 }}
                ref={headerGridRef}
              >
              {columns.map((column) => {
                const isActive = sortBy === column.key;
                const icon = !column.sortable
                  ? null
                  : isActive
                    ? (sortOrder === "asc" ? <ChevronUp className="h-3 w-3" aria-hidden /> : <ChevronDown className="h-3 w-3" aria-hidden />)
                    : <ChevronUp className="h-3 w-3 opacity-30" aria-hidden />;

                return column.sortable ? (
                  <button
                    key={column.key}
                    onClick={() => handleSortClick(column.key)}
                    className="flex items-center justify-center gap-1 w-full hover:text-foreground transition-colors cursor-pointer border-0 bg-transparent p-0 m-0"
                  >
                    <span className="dt-measure inline-flex items-center gap-1 px-1">
                      <span>{column.label}</span>
                      <span className="w-3 h-3">{icon}</span>
                    </span>
                  </button>
                ) : (
                  <div key={column.key} className="flex items-center justify-center w-full">
                    <span className="dt-measure inline-block px-1">{column.label}</span>
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {/* Список данных */}
          <div className="flex-1 overflow-y-auto py-2">
            {sortedData.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center py-12">
                  <div className="text-lg font-medium mb-2">{emptyMessage}</div>
                  <p className="text-sm text-muted-foreground">{emptyDescription}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {sortedData.map((item, rowIndex) => (
                  <Card
                    key={getRowKey(item)}
                    className={`p-0 mx-2 hover:shadow-md transition-all duration-200 hover:border-primary/20 ${
                      onRowClick ? "cursor-pointer" : ""
                    }`}
                    onClick={() => onRowClick?.(item)}
                  >
                    <div
                      className="grid gap-4 px-4 py-4 items-center min-h-[60px]"
                      style={{ gridTemplateColumns }}
                      ref={(el) => {
                        // сохраняем ref для измерения ширины колонок по индексу строки
                        rowGridRefs.current[rowIndex] = el;
                      }}
                    >
                      {columns.map((column) => (
                        <div
                          key={column.key}
                          className={`text-sm flex items-center justify-center w-full ${sortBy === column.key ? "text-accent font-bold" : ""}`}
                        >
                          <div className="dt-measure inline-flex items-center px-1">
                            {column.render(item)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Футер с количеством */}
          {sortedData.length > 0 && (
            <div
              className="text-xs text-muted-foreground text-center py-2 border-t bg-background"
              style={{ flexShrink: 0 }}
            >
              Показано {sortedData.length} из {data.length}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
