import { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Column<T> {
  key: string
  title: string
  render?: (row: T, index: number) => React.ReactNode
  width?: string
  align?: 'left' | 'center' | 'right'
  className?: string
}

interface TableProps<T> {
  columns: Column<T>[]
  data: T[]
  pageSize?: number
  showPagination?: boolean
  emptyText?: string
  className?: string
  rowClassName?: (row: T, index: number) => string | undefined
  onRowClick?: (row: T, index: number) => void
}

export default function Table<T extends object>({
  columns,
  data,
  pageSize = 10,
  showPagination = true,
  emptyText = '暂无数据',
  className,
  rowClassName,
  onRowClick,
}: TableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1)

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedData = useMemo(() => {
    if (!showPagination) return data
    const start = (safePage - 1) * pageSize
    return data.slice(start, start + pageSize)
  }, [data, safePage, pageSize, showPagination])

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const getAlignClass = (align?: 'left' | 'center' | 'right') => {
    switch (align) {
      case 'center':
        return 'text-center'
      case 'right':
        return 'text-right'
      default:
        return 'text-left'
    }
  }

  const renderPaginationButtons = () => {
    const buttons: (number | string)[] = []
    const maxVisible = 5

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        buttons.push(i)
      }
    } else {
      if (safePage <= 3) {
        for (let i = 1; i <= 4; i++) {
          buttons.push(i)
        }
        buttons.push('...')
        buttons.push(totalPages)
      } else if (safePage >= totalPages - 2) {
        buttons.push(1)
        buttons.push('...')
        for (let i = totalPages - 3; i <= totalPages; i++) {
          buttons.push(i)
        }
      } else {
        buttons.push(1)
        buttons.push('...')
        buttons.push(safePage - 1)
        buttons.push(safePage)
        buttons.push(safePage + 1)
        buttons.push('...')
        buttons.push(totalPages)
      }
    }

    return buttons
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl',
        className
      )}
    >
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5 bg-white/[0.02]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width }}
                  className={cn(
                    'px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white/60',
                    getAlignClass(col.align),
                    col.className
                  )}
                >
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-sm text-white/40"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIndex) => {
                const actualIndex = (safePage - 1) * pageSize + rowIndex
                return (
                  <tr
                    key={rowIndex}
                    onClick={() => onRowClick?.(row, actualIndex)}
                    className={cn(
                      'transition-colors',
                      actualIndex % 2 === 0 ? 'bg-transparent' : 'bg-white/[0.015]',
                      onRowClick ? 'cursor-pointer hover:bg-brand-500/5' : '',
                      rowClassName?.(row, actualIndex)
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-4 py-3 text-sm text-white/80',
                          getAlignClass(col.align),
                          col.className
                        )}
                      >
                        {col.render
                          ? col.render(row, actualIndex)
                          : String((row as Record<string, unknown>)[col.key] ?? '')}
                      </td>
                    ))}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {showPagination && data.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/5 px-4 py-3 sm:flex-row">
          <p className="text-xs text-white/40">
            共 {data.length} 条记录，第 {safePage}/{totalPages} 页
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => goToPage(1)}
              disabled={safePage === 1}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border border-white/5 text-white/60 transition-all',
                safePage === 1
                  ? 'cursor-not-allowed opacity-40'
                  : 'hover:border-brand-500/30 hover:bg-brand-500/10 hover:text-brand-400'
              )}
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => goToPage(safePage - 1)}
              disabled={safePage === 1}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border border-white/5 text-white/60 transition-all',
                safePage === 1
                  ? 'cursor-not-allowed opacity-40'
                  : 'hover:border-brand-500/30 hover:bg-brand-500/10 hover:text-brand-400'
              )}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {renderPaginationButtons().map((page, idx) =>
              typeof page === 'number' ? (
                <button
                  key={idx}
                  onClick={() => goToPage(page)}
                  className={cn(
                    'flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-sm transition-all',
                    page === safePage
                      ? 'border-brand-500/30 bg-brand-500/15 text-brand-400'
                      : 'border-white/5 text-white/60 hover:border-brand-500/30 hover:bg-brand-500/10 hover:text-brand-400'
                  )}
                >
                  {page}
                </button>
              ) : (
                <span
                  key={idx}
                  className="flex h-8 w-8 items-center justify-center text-white/30"
                >
                  ...
                </span>
              )
            )}

            <button
              onClick={() => goToPage(safePage + 1)}
              disabled={safePage === totalPages}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border border-white/5 text-white/60 transition-all',
                safePage === totalPages
                  ? 'cursor-not-allowed opacity-40'
                  : 'hover:border-brand-500/30 hover:bg-brand-500/10 hover:text-brand-400'
              )}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => goToPage(totalPages)}
              disabled={safePage === totalPages}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border border-white/5 text-white/60 transition-all',
                safePage === totalPages
                  ? 'cursor-not-allowed opacity-40'
                  : 'hover:border-brand-500/30 hover:bg-brand-500/10 hover:text-brand-400'
              )}
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
