import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Search } from 'lucide-react';

import { Input } from '@shared/ui/input';

export interface Column<T> {
  key: string;
  label: string;
  width?: string;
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
  height = 'calc(100vh - 180px)',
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
    return columns.map((col) => col.width || '1fr').join(' ');
  }, [columns]);

  const showingCount = sortedData.length;
  const total = totalCount ?? data.length;

  return (
    <div className="flex flex-col gap-4">
      {(!hideSearch || customActions) && (
        <div className="flex gap-4 items-center">
          {customActions}
          {!hideSearch && (
            <div className="relative flex-1 max-w-2xl">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder={searchPlaceholder}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10 bg-white border-gray-200"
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
          className="rounded-xl border border-gray-200 overflow-hidden bg-white"
          style={{ height }}
        >
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="overflow-auto h-full"
          >
            <table className="w-full border-collapse table-fixed">
              <thead className="sticky top-0 z-10 bg-white">
                <tr className="border-b border-gray-200">
                  {columns.map((column) => {
                    const isActive = sortBy === column.key;
                    return (
                      <th
                        key={column.key}
                        className="px-3 py-3 text-center text-xs font-medium text-gray-500 bg-gray-50/80"
                        style={{ width: column.width }}
                      >
                        {column.sortable ? (
                          <button
                            onClick={() => handleSortClick(column.key)}
                            className={`
                              inline-flex items-center justify-center gap-1 hover:text-gray-900 transition-colors w-full
                              ${isActive ? 'text-primary' : ''}
                            `}
                          >
                            {column.label}
                            {isActive && (
                              sortOrder === 'asc' 
                                ? <ChevronUp className="h-3 w-3 flex-shrink-0" />
                                : <ChevronDown className="h-3 w-3 flex-shrink-0" />
                            )}
                          </button>
                        ) : (
                          <span className="block text-center">{column.label}</span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {sortedData.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className="text-center py-16">
                      <div className="text-gray-500">
                        <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <div className="text-lg font-medium mb-1">{emptyMessage}</div>
                        <p className="text-sm">{emptyDescription}</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  sortedData.map((item) => (
                    <tr
                      key={getRowKey(item)}
                      className={`
                        border-b border-gray-100 hover:bg-gray-50/50 transition-colors
                        ${onRowClick ? 'cursor-pointer' : ''}
                      `}
                      onClick={() => onRowClick?.(item)}
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className="px-3 py-4 text-sm text-gray-900 align-middle text-center break-words"
                        >
                          {column.render(item)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
                {(loadingMore || isScrollLoading) && (
                  <tr>
                    <td colSpan={columns.length} className="text-center py-4">
                      <Loader2 className="h-5 w-5 animate-spin text-primary inline mr-2" />
                      <span className="text-sm text-gray-500">Загрузка...</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {sortedData.length > 0 && (
            <div className="px-4 py-2 border-t border-gray-100 bg-gray-50/50 text-xs text-gray-500">
              Показано <span className="font-medium">{showingCount}</span> из{' '}
              <span className="font-medium">{total}</span>
              {hasMore && <span className="ml-2 text-primary">↓ Прокрутите для загрузки</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
