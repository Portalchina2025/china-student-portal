import { ReactNode, useCallback, useLayoutEffect, useRef,useState } from "react";
import { ChevronDown,ChevronUp, Loader2, Search } from "lucide-react";

import { Card } from "@shared/ui/card";
import { Input } from "@shared/ui/input";

export interface Column<T> {
  key: string;
  label: string;
  width: string;
  sortable?: boolean;
  render: (item: T) => ReactNode;
  sortFn?: (a: T, b: T) => number;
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
  customActions?: ReactNode;
  height?: string;
  getRowKey: (item: T) => string;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  totalCount?: number;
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
  onLoadMore,
  hasMore = false,
  loadingMore = false,
  totalCount,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const handleScroll = useCallback(() => {
    if (!onLoadMore || !hasMore || loadingMore) return;
    
    const container = scrollContainerRef.current;
    if (!container) return;
    
    const { scrollTop, scrollHeight, clientHeight } = container;
    const scrollThreshold = 200;
    
    if (scrollHeight - scrollTop - clientHeight < scrollThreshold) {
      onLoadMore();
    }
  }, [onLoadMore, hasMore, loadingMore]);

  const filteredData = data.filter((item) => searchFn(item, searchQuery));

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
        setSortBy(null);
        setSortOrder("asc");
      }
    } else {
      setSortBy(columnKey);
      setSortOrder("asc");
    }
  };

  const defaultGridTemplateColumns = columns.map((col) => col.width).join(" ");

  const [computedGridTemplateColumns, setComputedGridTemplateColumns] = useState<string | null>(null);

  const headerGridRef = useRef<HTMLDivElement | null>(null);
  const rowGridRefs = useRef<Array<HTMLDivElement | null>>([]);

  useLayoutEffect(() => {
    if (columns.length === 0) return;

    const columnMaxWidths: number[] = new Array(columns.length).fill(0);

    const headerEl = headerGridRef.current;
    if (headerEl) {
      const headerCells = Array.from(headerEl.children) as HTMLElement[];
      for (let i = 0; i < Math.min(columns.length, headerCells.length); i += 1) {
        const measureEl = (headerCells[i].querySelector('.dt-measure') as HTMLElement) || headerCells[i];
        columnMaxWidths[i] = Math.max(columnMaxWidths[i], Math.ceil(measureEl.getBoundingClientRect().width));
      }
    }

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

    if (columnMaxWidths.some((w) => w > 0)) {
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

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Загрузка...</div>
        </div>
      ) : (
        <div
          className="border rounded-lg overflow-hidden flex flex-col"
          style={{ height, gap: 0 }}
        >
          {sortedData.length > 0 && (
            <div className="mx-2">
              <div
                className="grid gap-4 px-4 py-2 text-xs font-bold text-foreground tracking-wider border-b bg-background items-center"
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

          <div 
            className="flex-1 overflow-y-auto py-2"
            ref={scrollContainerRef}
            onScroll={handleScroll}
          >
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
                {loadingMore && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-sm text-muted-foreground">Загрузка...</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {sortedData.length > 0 && (
            <div
              className="text-xs text-muted-foreground text-center py-2 border-t bg-background"
              style={{ flexShrink: 0 }}
            >
              Показано {sortedData.length} из {totalCount ?? data.length}
              {hasMore && " • Прокрутите для загрузки ещё"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
