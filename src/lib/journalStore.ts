import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface JournalEntry {
  id: string
  title: string
  content: string
  date: Date
  mood?: string | null
}

interface JournalStore {
  entries: JournalEntry[]
  streakCount: number
  lastEntryDate: Date | null
  addEntry: (entry: Omit<JournalEntry, 'id' | 'date'>) => void
  updateEntry: (id: string, updates: Partial<Omit<JournalEntry, 'id' | 'date'>>) => void
  deleteEntry: (id: string) => void
  clearEntries: () => void
  getEntry: (id: string) => JournalEntry | undefined
  recomputeStreak: () => void
}

export const useJournalStore = create<JournalStore>()(
  persist(
    (set, get) => ({
      entries: [],
      streakCount: 0,
      lastEntryDate: null,
      
      addEntry: (entryData) => {
        const newEntry: JournalEntry = {
          ...entryData,
          id: crypto.randomUUID(),
          date: new Date(),
        }
        set((state) => ({
          entries: [newEntry, ...state.entries],
        }))
        get().recomputeStreak()
      },
      
      updateEntry: (id, updates) => {
        set((state) => ({
          entries: state.entries.map((entry) =>
            entry.id === id
              ? { ...entry, ...updates }
              : entry
          ),
        }))
        // Streak might change if user edits dates in the future; recompute for safety
        get().recomputeStreak()
      },
      
      deleteEntry: (id) => {
        set((state) => ({
          entries: state.entries.filter((entry) => entry.id !== id),
        }))
        get().recomputeStreak()
      },
      
      clearEntries: () => {
        set({ entries: [], streakCount: 0, lastEntryDate: null })
      },
      
      getEntry: (id) => {
        return get().entries.find((entry) => entry.id === id)
      },

      recomputeStreak: () => {
        const entries = get().entries
        if (entries.length === 0) {
          set({ streakCount: 0, lastEntryDate: null })
          return
        }
        // Build set of unique day strings
        const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`
        const daySet = new Set(entries.map(e => dayKey(new Date(e.date))))

        let count = 0
        const today = new Date()
        let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate())
        while (daySet.has(dayKey(cursor))) {
          count += 1
          cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1)
        }
        // last entry date
        const latest = entries.reduce((acc, e) => (new Date(e.date) > acc ? new Date(e.date) : acc), new Date(0))
        set({ streakCount: count, lastEntryDate: latest })
      }
    }),
    {
      name: 'journal-storage',
      partialize: (state) => ({ entries: state.entries, streakCount: state.streakCount, lastEntryDate: state.lastEntryDate }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          if (state.entries) {
            state.entries = state.entries.map(entry => ({
              ...entry,
              date: new Date(entry.date)
            }))
          }
          if (state.lastEntryDate) {
            state.lastEntryDate = new Date(state.lastEntryDate)
          }
        }
      },
    }
  )
)