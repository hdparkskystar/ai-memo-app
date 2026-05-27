'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Memo, MemoFormData } from '@/types/memo'
import { supabaseMemoUtils } from '@/utils/supabaseMemos'

export const useMemos = () => {
  const [memos, setMemos] = useState<Memo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const loadMemos = useCallback(async () => {
    setLoading(true)
    try {
      const loadedMemos = await supabaseMemoUtils.getMemos()
      setMemos(loadedMemos)
    } catch (error) {
      console.error('Failed to load memos:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  // 메모 로드
  useEffect(() => {
    void loadMemos()
  }, [loadMemos])

  // 메모 생성
  const createMemo = useCallback(
    async (formData: MemoFormData): Promise<Memo> => {
      const now = new Date().toISOString()
      const newMemo: Memo = {
        id: uuidv4(),
        ...formData,
        createdAt: now,
        updatedAt: now,
      }

      const savedMemo = await supabaseMemoUtils.addMemo(newMemo)
      setMemos(prev => [savedMemo, ...prev])

      return savedMemo
    },
    []
  )

  // 메모 업데이트
  const updateMemo = useCallback(
    async (id: string, formData: MemoFormData): Promise<void> => {
      const existingMemo = memos.find(memo => memo.id === id)
      if (!existingMemo) return

      const contentChanged = formData.content !== existingMemo.content
      const updatedMemo = await supabaseMemoUtils.updateMemo(id, formData, {
        clearSummary: contentChanged,
      })
      setMemos(prev => prev.map(memo => (memo.id === id ? updatedMemo : memo)))
    },
    [memos]
  )

  // 메모 삭제
  const deleteMemo = useCallback(async (id: string): Promise<void> => {
    await supabaseMemoUtils.deleteMemo(id)
    setMemos(prev => prev.filter(memo => memo.id !== id))
  }, [])

  // 메모 검색
  const searchMemos = useCallback((query: string): void => {
    setSearchQuery(query)
  }, [])

  // 카테고리 필터링
  const filterByCategory = useCallback((category: string): void => {
    setSelectedCategory(category)
  }, [])

  // 특정 메모 가져오기
  const getMemoById = useCallback(
    (id: string): Memo | undefined => {
      return memos.find(memo => memo.id === id)
    },
    [memos]
  )

  // 필터링된 메모 목록
  const filteredMemos = useMemo(() => {
    let filtered = memos

    // 카테고리 필터링
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(memo => memo.category === selectedCategory)
    }

    // 검색 필터링
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        memo =>
          memo.title.toLowerCase().includes(query) ||
          memo.content.toLowerCase().includes(query) ||
          memo.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    return filtered
  }, [memos, selectedCategory, searchQuery])

  // 메모 AI 요약 (캐시 우선)
  const summarizeMemo = useCallback(
    async (id: string, { force = false } = {}): Promise<string> => {
      const memo = memos.find(m => m.id === id)
      if (!memo) throw new Error('메모를 찾을 수 없습니다.')

      const isFresh =
        memo.summary &&
        memo.summaryUpdatedAt &&
        memo.summaryUpdatedAt >= memo.updatedAt

      if (isFresh && !force) return memo.summary!

      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: memo.content }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? 'AI 요약에 실패했습니다.')
      }

      const { summary } = await res.json()
      const summaryUpdatedAt = new Date().toISOString()
      const updatedMemo = await supabaseMemoUtils.updateSummary(
        id,
        summary,
        summaryUpdatedAt
      )

      setMemos(prev => prev.map(m => (m.id === id ? updatedMemo : m)))

      return summary
    },
    [memos]
  )

  // 모든 메모 삭제
  const clearAllMemos = useCallback(async (): Promise<void> => {
    await supabaseMemoUtils.clearMemos()
    setMemos([])
    setSearchQuery('')
    setSelectedCategory('all')
  }, [])

  // 통계 정보
  const stats = useMemo(() => {
    const totalMemos = memos.length
    const categoryCounts = memos.reduce(
      (acc, memo) => {
        acc[memo.category] = (acc[memo.category] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return {
      total: totalMemos,
      byCategory: categoryCounts,
      filtered: filteredMemos.length,
    }
  }, [memos, filteredMemos])

  return {
    // 상태
    memos: filteredMemos,
    allMemos: memos,
    loading,
    searchQuery,
    selectedCategory,
    stats,

    // 메모 CRUD
    createMemo,
    updateMemo,
    deleteMemo,
    getMemoById,
    summarizeMemo,

    // 필터링 & 검색
    searchMemos,
    filterByCategory,

    // 유틸리티
    clearAllMemos,
  }
}
