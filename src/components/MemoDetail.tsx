'use client'

import { useState, useEffect } from 'react'
import { Memo, MEMO_CATEGORIES } from '@/types/memo'
import MarkdownPreview from './MarkdownPreview'

interface MemoDetailProps {
  memo: Memo | null
  isOpen: boolean
  onClose: () => void
  onEdit: (memo: Memo) => void
  onDelete: (id: string) => void | Promise<void>
  onSummarize: (id: string, options?: { force?: boolean }) => Promise<string>
}

export default function MemoDetail({
  memo,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onSummarize,
}: MemoDetailProps) {
  const [summaryText, setSummaryText] = useState<string | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && memo) {
      setSummaryText(memo.summary ?? null)
      setSummaryError(null)
    }
  }, [isOpen, memo])

  if (!isOpen || !memo) return null

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      personal: 'bg-blue-100 text-blue-800',
      work: 'bg-green-100 text-green-800',
      study: 'bg-purple-100 text-purple-800',
      idea: 'bg-yellow-100 text-yellow-800',
      other: 'bg-gray-100 text-gray-800',
    }
    return colors[category] ?? colors.other
  }

  const handleDelete = async () => {
    if (window.confirm('정말로 이 메모를 삭제하시겠습니까?')) {
      try {
        await onDelete(memo.id)
        onClose()
      } catch (error) {
        console.error('Failed to delete memo:', error)
        alert('메모 삭제 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.')
      }
    }
  }

  const handleEdit = () => {
    onEdit(memo)
    onClose()
  }

  const handleSummarize = async (force = false) => {
    setSummaryLoading(true)
    setSummaryError(null)
    try {
      const result = await onSummarize(memo.id, { force })
      setSummaryText(result)
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : 'AI 요약 중 오류가 발생했습니다.'
      )
    } finally {
      setSummaryLoading(false)
    }
  }

  const isTooShort = memo.content.trim().length < 50

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex justify-between items-start p-6 border-b border-gray-100">
          <div className="flex-1 pr-4">
            <h2 className="text-xl font-bold text-gray-900 leading-tight">
              {memo.title}
            </h2>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium ${getCategoryColor(memo.category)}`}
              >
                {MEMO_CATEGORIES[
                  memo.category as keyof typeof MEMO_CATEGORIES
                ] ?? memo.category}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
            aria-label="닫기"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* AI 요약 섹션 */}
          <div className="rounded-lg border border-purple-100 bg-purple-50 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <svg
                  className="w-4 h-4 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                  />
                </svg>
                <span className="text-sm font-medium text-purple-800">
                  AI 요약
                </span>
              </div>
              <div className="flex items-center gap-2">
                {isTooShort ? (
                  <span className="text-xs text-gray-400">
                    내용이 너무 짧습니다
                  </span>
                ) : (
                  <button
                    onClick={() => handleSummarize(!!summaryText)}
                    disabled={summaryLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
                  >
                    {summaryLoading ? (
                      <>
                        <svg
                          className="w-3 h-3 animate-spin"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                          />
                        </svg>
                        요약 중...
                      </>
                    ) : summaryText ? (
                      '다시 생성'
                    ) : (
                      'AI로 요약하기'
                    )}
                  </button>
                )}
              </div>
            </div>

            {summaryLoading && (
              <p className="text-sm text-purple-500 italic">
                Gemini가 요약하는 중입니다...
              </p>
            )}

            {summaryError && !summaryLoading && (
              <p className="text-sm text-red-600">{summaryError}</p>
            )}

            {summaryText && !summaryLoading && !summaryError && (
              <p className="text-sm text-gray-700 leading-relaxed">
                {summaryText}
              </p>
            )}

            {!summaryText &&
              !summaryLoading &&
              !summaryError &&
              !isTooShort && (
                <p className="text-sm text-purple-400 italic">
                  &apos;AI로 요약하기&apos; 버튼을 눌러 메모를 요약해보세요.
                </p>
              )}
          </div>

          {/* 메모 본문 */}
          <MarkdownPreview content={memo.content} />

          {/* 태그 */}
          {memo.tags.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">태그</p>
              <div className="flex gap-2 flex-wrap">
                {memo.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-2.5 py-1 bg-gray-100 text-gray-600 text-xs rounded-md"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 푸터 */}
        <div className="border-t border-gray-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-400 space-y-0.5">
              <p>작성: {formatDate(memo.createdAt)}</p>
              {memo.createdAt !== memo.updatedAt && (
                <p>수정: {formatDate(memo.updatedAt)}</p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                삭제
              </button>
              <button
                onClick={handleEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                편집
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
