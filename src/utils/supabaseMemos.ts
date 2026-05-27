import { Memo, MemoFormData } from '@/types/memo'
import { Database } from '@/types/database'
import { getSupabaseClient } from '@/lib/supabase/client'

type MemoRow = Database['public']['Tables']['memos']['Row']
type MemoInsert = Database['public']['Tables']['memos']['Insert']
type MemoUpdate = Database['public']['Tables']['memos']['Update']

const toMemo = (row: MemoRow): Memo => ({
  id: row.id,
  title: row.title,
  content: row.content,
  category: row.category,
  tags: row.tags ?? [],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  summary: row.summary ?? undefined,
  summaryUpdatedAt: row.summary_updated_at ?? undefined,
})

const toMemoInsert = (memo: Memo): MemoInsert => ({
  id: memo.id,
  title: memo.title,
  content: memo.content,
  category: memo.category,
  tags: memo.tags,
  summary: memo.summary ?? null,
  summary_updated_at: memo.summaryUpdatedAt ?? null,
  created_at: memo.createdAt,
  updated_at: memo.updatedAt,
})

const toMemoUpdate = (
  formData: MemoFormData,
  updatedAt: string
): MemoUpdate => ({
  title: formData.title,
  content: formData.content,
  category: formData.category,
  tags: formData.tags,
  updated_at: updatedAt,
})

export const supabaseMemoUtils = {
  getMemos: async (): Promise<Memo[]> => {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('memos')
      .select('*')
      .order('updated_at', { ascending: false })

    if (error) throw error

    return (data ?? []).map(toMemo)
  },

  addMemo: async (memo: Memo): Promise<Memo> => {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('memos')
      .insert(toMemoInsert(memo))
      .select()
      .single()

    if (error) throw error

    return toMemo(data)
  },

  updateMemo: async (
    id: string,
    formData: MemoFormData,
    options?: {
      clearSummary?: boolean
    }
  ): Promise<Memo> => {
    const client = getSupabaseClient()
    const updatedAt = new Date().toISOString()
    const updatePayload: MemoUpdate = {
      ...toMemoUpdate(formData, updatedAt),
      ...(options?.clearSummary
        ? { summary: null, summary_updated_at: null }
        : {}),
    }

    const { data, error } = await client
      .from('memos')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return toMemo(data)
  },

  deleteMemo: async (id: string): Promise<void> => {
    const client = getSupabaseClient()
    const { error } = await client.from('memos').delete().eq('id', id)

    if (error) throw error
  },

  updateSummary: async (
    id: string,
    summary: string,
    summaryUpdatedAt: string
  ): Promise<Memo> => {
    const client = getSupabaseClient()
    const { data, error } = await client
      .from('memos')
      .update({
        summary,
        summary_updated_at: summaryUpdatedAt,
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return toMemo(data)
  },

  clearMemos: async (): Promise<void> => {
    const client = getSupabaseClient()
    const { error } = await client.from('memos').delete().not('id', 'is', null)

    if (error) throw error
  },
}
