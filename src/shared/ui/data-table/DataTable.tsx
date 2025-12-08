import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Search } from 'lucide-react';

import { Input } from '@shared/ui/input';

export interface Column<T> {
  key: string;
  label: string;
  width?: string;
  minWidth?: string;
  sortable?: boolean;
  render: (item: T) => ReactNode;
  sortFn?: (a: T, b: T) => number;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (item: T) => void;
  searchPlaceholder?: string;
  searchFn?: (item: T, query: string) => boolean;
  emptyMessage?: string;
  emptyDescription?: string;
  loading?: boolean;
  customActions?: ReactNode;
  height?: string;
  getRowKey: (item: T) => string;
  onLoadMore?: () => Promise<void> | void;
  hasMore?: boolean;
  loadingMore?: boolean;
  totalCount?: number;
  hideSearch?: boolean;
}

export function DataTable<T>({
  data,
  columns,
  onRowClick,
  searchPlaceholder = 'Поиск...',
  searchFn,
  emptyMessage = 'Записи не найдены',
  emptyDescription = 'Попробуйте изменить фильтры',
  loading = false,
  customActions,
  height = 'calc(100vh - 240px)',
  getRowKey,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
  totalCount,
  hideSearch = false
}: DataTableProps<T>) {
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [isScrollLoading, setIsScrollLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleScroll = useCallback(() => {
    if (!onLoadMore || !hasMore || loadingMore || isScrollLoading) return;

    const container = scrollContainerRef.current;
    if (!container) return;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const scrollThreshold = 300;

    if (scrollHeight - scrollTop - clientHeight < scrollThreshold) {
      setIsScrollLoading(true);
      Promise.resolve(onLoadMore()).finally(() => {
        setIsScrollLoading(false);
      });
    }
  }, [onLoadMore, hasMore, loadingMore, isScrollLoading]);

  const filteredData = useMemo(() => {
    if (!searchFn || !searchQuery) return data;
    return data.filter((item) => searchFn(item, searchQuery));
  }, [data, searchFn, searchQuery]);

  const sortedData = useMemo(() => {
    if (!sortBy) return filteredData;

    const column = columns.find((col) => col.key === sortBy);
    if (!column?.sortFn) return filteredData;

    return [...filteredData].sort((a, b) => {
      const compareResult = column.sortFn!(a, b);
      return sortOrder === 'asc' ? compareResult : -compareResult;
    });
  }, [filteredData, sortBy, sortOrder, columns]);

  const handleSortClick = (columnKey: string) => {
    if (sortBy === columnKey) {
      if (sortOrder === 'asc') {
        setSortOrder('desc');
      } else {
        setSortBy(null);
        setSortOrder('asc');
      }
    } else {
      setSortBy(columnKey);
      setSortOrder('asc');
    }
  };

  const gridTemplateColumns = useMemo(() => {
    return columns
      .map((col) => {
        if (col.width) return col.width;
        if (col.minWidth) return `minmax(${col.minWidth}, 1fr)`;
        return 'minmax(100px, 1fr)';
      })
      .join(' ');
  }, [columns]);

  const showingCount = sortedData.length;
  const total = totalCount ?? data.length;

  return (
    <div className="flex flex-col gap-4">
      {(!hideSearch || customActions) && (
        <div className="flex gap-4 items-center">
          {customActions}
          {!hideSearch && (
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder={searchPlaceholder}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10 bg-white border-slate-200 focus:border-primary/50 focus:ring-primary/20"
              />
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div
          className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08)]"
          style={{ height }}
        >
          {sortedData.length > 0 && (
            <div
              className="grid gap-0 bg-slate-50 border-b border-slate-200 sticky top-0 z-10"
              style={{ gridTemplateColumns }}
            >
              {columns.map((column) => {
                const isActive = sortBy === column.key;
                const icon = !column.sortable ? null : isActive ? (
                  sortOrder === 'asc' ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 opacity-0 group-hover:opacity-40 transition-opacity" />
                );

                return column.sortable ? (
                  <button
                    key={column.key}
                    onClick={() => handleSortClick(column.key)}
                    className={`
                      group flex items-center justify-center gap-1.5 px-4 py-3.5
                      text-xs font-semibold tracking-wide text-slate-600
                      hover:text-slate-900 hover:bg-slate-100/50
                      transition-all cursor-pointer border-0 bg-transparent
                      ${isActive ? 'text-primary bg-primary/5' : ''}
                    `}
                  >
                    <span>{column.label}</span>
                    {icon}
                  </button>
                ) : (
                  <div
                    key={column.key}
                    className="flex items-center justify-center px-4 py-3.5 text-xs font-semibold tracking-wide text-slate-600"
                  >
                    {column.label}
                  </div>
                );
              })}
            </div>
          )}

          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="overflow-y-auto"
            style={{ height: sortedData.length > 0 ? 'calc(100% - 90px)' : '100%' }}
          >
            {sortedData.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center py-16">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
                    <Search className="h-7 w-7 text-slate-400" />
                  </div>
                  <div className="text-lg font-medium text-slate-700 mb-1">{emptyMessage}</div>
                  <p className="text-sm text-slate-500">{emptyDescription}</p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {sortedData.map((item) => (
                  <div
                    key={getRowKey(item)}
                    className={`
                      grid gap-0 items-center min-h-[72px] bg-white
                      hover:bg-slate-50/80 transition-colors duration-150
                      ${onRowClick ? 'cursor-pointer' : ''}
                    `}
                    style={{ gridTemplateColumns }}
                    onClick={() => onRowClick?.(item)}
                  >
                    {columns.map((column) => (
                      <div
                        key={column.key}
                        className={`
                          px-4 py-4 text-sm flex items-center justify-center
                          ${sortBy === column.key ? 'bg-primary/[0.02]' : ''}
                        `}
                      >
                        {column.render(item)}
                      </div>
                    ))}
                  </div>
                ))}

                {(loadingMore || isScrollLoading) && (
                  <div className="flex items-center justify-center py-6 bg-slate-50/50">
                    <Loader2 className="h-5 w-5 animate-spin text-primary mr-2" />
                    <span className="text-sm text-slate-500">Загрузка...</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {sortedData.length > 0 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500">
              <span>
                Показано <span className="font-medium text-slate-700">{showingCount}</span> из{' '}
                <span className="font-medium text-slate-700">{total}</span>
              </span>
              {hasMore && <span className="text-primary/70">Прокрутите для загрузки ещё ↓</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
