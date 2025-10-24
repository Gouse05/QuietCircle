'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Edit2, Trash2, Download, Upload, Calendar, BookOpen, Sparkles } from 'lucide-react'
import { useJournalStore, JournalEntry } from '@/lib/journalStore'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'

type FilterType = 'all' | 'today' | 'week'

export default function JournalPage() {
  const { entries, addEntry, updateEntry, deleteEntry, clearEntries } = useJournalStore()
  const { streakCount } = useJournalStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    mood: '' as string
  })
  const [isImporting, setIsImporting] = useState(false)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [summary, setSummary] = useState<string | null>(null)

  // Auto-save effect for editing
  useEffect(() => {
    if (editingEntry && formData.title && formData.content) {
      const timeoutId = setTimeout(() => {
        updateEntry(editingEntry.id, formData)
      }, 1000)
      return () => clearTimeout(timeoutId)
    }
  }, [formData, editingEntry, updateEntry])

  const filteredEntries = entries.filter(entry => {
    const matchesSearch = entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         entry.content.toLowerCase().includes(searchQuery.toLowerCase())
    
    if (!matchesSearch) return false

    const entryDate = new Date(entry.date)
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)

    switch (filter) {
      case 'today':
        return entryDate >= today
      case 'week':
        return entryDate >= weekAgo
      default:
        return true
    }
  })

  const handleNewEntry = () => {
    setEditingEntry(null)
    setFormData({ title: '', content: '', mood: '' })
    setIsDialogOpen(true)
  }

  const handleEditEntry = (entry: JournalEntry) => {
    setEditingEntry(entry)
    setFormData({ title: entry.title, content: entry.content, mood: entry.mood || '' })
    setIsDialogOpen(true)
  }

  const handleSave = () => {
    if (!formData.title.trim() || !formData.content.trim()) return

    if (editingEntry) {
      updateEntry(editingEntry.id, { title: formData.title, content: formData.content, mood: formData.mood || null })
    } else {
      addEntry({ title: formData.title, content: formData.content, mood: formData.mood || null })
    }
    
    setIsDialogOpen(false)
    setFormData({ title: '', content: '', mood: '' })
    setEditingEntry(null)
  }

  const handleDelete = () => {
    if (editingEntry) {
      deleteEntry(editingEntry.id)
      setIsDialogOpen(false)
      setEditingEntry(null)
    }
  }

  const handleExport = () => {
    const dataStr = JSON.stringify(entries, null, 2)
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
    
    const exportFileDefaultName = `journal-entries-${new Date().toISOString().split('T')[0]}.json`
    
    const linkElement = document.createElement('a')
    linkElement.setAttribute('href', dataUri)
    linkElement.setAttribute('download', exportFileDefaultName)
    linkElement.click()
  }

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target?.result as string)
        if (Array.isArray(importedData)) {
          // Parse dates and add to store
          const parsedEntries = importedData.map(entry => ({
            ...entry,
            date: new Date(entry.date),
            id: entry.id || crypto.randomUUID() // Generate new ID if missing
          }))
          
          // Merge with existing entries (avoid duplicates by ID)
          const existingIds = new Set(entries.map(e => e.id))
          const newEntries = parsedEntries.filter(entry => !existingIds.has(entry.id))
          
          if (newEntries.length > 0) {
            // Add each new entry using the store's addEntry method
            newEntries.forEach(entry => {
              addEntry({
                title: entry.title,
                content: entry.content
              })
            })
            alert(`Successfully imported ${newEntries.length} entries!`)
          } else {
            alert('No new entries to import (all entries already exist).')
          }
        } else {
          alert('Invalid file format. Please select a valid JSON file.')
        }
      } catch (error) {
        alert('Error reading file. Please make sure it\'s a valid JSON file.')
      }
    }
    reader.readAsText(file)
    event.target.value = '' // Reset file input
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date))
  }

  const getPreviewText = (content: string) => {
    return content.length > 100 ? content.substring(0, 100) + '...' : content
  }

  const MOODS = [
    { value: '🙂', label: 'Calm' },
    { value: '😊', label: 'Happy' },
    { value: '😔', label: 'Down' },
    { value: '😤', label: 'Stressed' },
    { value: '😴', label: 'Tired' },
    { value: '🤗', label: 'Grateful' },
  ]

  const handleSummarize = async () => {
    if (entries.length === 0) return
    try {
      setIsSummarizing(true)
      setSummary(null)
      const payload = {
        entries: entries.map(e => ({ id: e.id, title: e.title, content: e.content, mood: e.mood || null, date: new Date(e.date).toISOString() }))
      }
      const base = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'
      const res = await fetch(`${base}/ai/journal-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) throw new Error('Failed to summarize')
      const data = await res.json()
      setSummary(data.summary || data.affirmations || 'No summary available')
    } catch (e) {
      setSummary('Unable to fetch AI reflection right now.')
    } finally {
      setIsSummarizing(false)
    }
  }

  const handleExportPdf = async () => {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    let y = 10
    doc.setFontSize(16)
    doc.text('QuietCircle Journal', 10, y)
    y += 8
    doc.setFontSize(11)
    entries.forEach((e, idx) => {
      const title = `${idx + 1}. ${e.title} ${e.mood ? `(${e.mood})` : ''}`
      const date = new Date(e.date).toLocaleString()
      const content = e.content
      const lines = doc.splitTextToSize(content, 180)
      const needed = 6 + lines.length * 6
      if (y + needed > 280) { doc.addPage(); y = 10 }
      doc.setFont(undefined, 'bold'); doc.text(title, 10, y); doc.setFont(undefined, 'normal')
      y += 6
      doc.text(date, 10, y)
      y += 6
      doc.text(lines, 10, y)
      y += lines.length * 6 + 6
    })
    doc.save(`journal-${new Date().toISOString().slice(0,10)}.pdf`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-6">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Journal</h1>
              <p className="text-gray-600 mt-1">Capture your thoughts and memories</p>
              <div className="mt-2 text-sm">
                <Badge variant="secondary" className="mr-2">Streak: {streakCount} day{streakCount === 1 ? '' : 's'}</Badge>
                {summary && (
                  <span className="text-gray-500">AI reflection ready</span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSummarize} variant="outline" className="flex items-center gap-2" disabled={entries.length === 0 || isSummarizing}>
                <Sparkles className="h-4 w-4" />
                {isSummarizing ? 'Reflecting…' : 'AI Reflection'}
              </Button>
              <Button
                onClick={handleExportPdf}
                variant="outline"
                className="flex items-center gap-2"
                disabled={entries.length === 0}
              >
                <Download className="h-4 w-4" />
                Export PDF
              </Button>
              <div className="relative">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  id="import-file"
                />
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  asChild
                >
                  <label htmlFor="import-file" className="cursor-pointer">
                    <Upload className="h-4 w-4" />
                    Import
                  </label>
                </Button>
              </div>
              <Button
                onClick={handleNewEntry}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                New Entry
              </Button>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search entries..."
                className="pl-10"
              />
            </div>
            <Select value={filter} onValueChange={(value: FilterType) => setFilter(value)}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Entries</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Entries Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredEntries.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="col-span-full text-center py-16"
              >
                {searchQuery || filter !== 'all' ? (
                  <>
                    <Search className="h-16 w-16 text-gray-300 mx-auto mb-6" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-3">
                      No entries found
                    </h3>
                    <p className="text-gray-500 mb-6 max-w-md mx-auto">
                      Try adjusting your search terms or filter criteria to find what you're looking for.
                    </p>
                    <div className="flex gap-3 justify-center">
                      <Button 
                        variant="outline" 
                        onClick={() => setSearchQuery('')}
                        className="flex items-center gap-2"
                      >
                        Clear Search
                      </Button>
                      <Button 
                        onClick={() => setFilter('all')}
                        variant="outline"
                        className="flex items-center gap-2"
                      >
                        Show All
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="relative mb-8">
                      <BookOpen className="h-20 w-20 text-blue-400 mx-auto mb-4" />
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                        <Plus className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-3">
                      Start Your Journal Journey
                    </h3>
                    <p className="text-gray-600 mb-8 max-w-lg mx-auto leading-relaxed">
                      Capture your thoughts, memories, and experiences. Your personal journal is waiting to be filled with meaningful moments.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <Button 
                        onClick={handleNewEntry} 
                        className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
                        size="lg"
                      >
                        <Plus className="h-5 w-5 mr-2" />
                        Create Your First Entry
                      </Button>
                      <div className="relative">
                        <input
                          type="file"
                          accept=".json"
                          onChange={handleImport}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          id="import-file-empty"
                        />
                        <Button 
                          variant="outline" 
                          className="px-8 py-3 text-lg"
                          asChild
                        >
                          <label htmlFor="import-file-empty" className="cursor-pointer">
                            <Upload className="h-5 w-5 mr-2" />
                            Import Existing Entries
                          </label>
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            ) : (
              filteredEntries.map((entry) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  layout
                >
                  <Card 
                    className="group h-full cursor-pointer hover:shadow-lg transition-all duration-200 border-gray-200 hover:border-blue-300"
                    onClick={() => handleEditEntry(entry)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg font-semibold text-gray-900 line-clamp-2">
                          {entry.title}
                        </CardTitle>
                        {entry.mood && <Badge variant="secondary">{entry.mood}</Badge>}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEditEntry(entry)
                          }}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-3">
                      <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">
                        {getPreviewText(entry.content)}
                      </p>
                    </CardContent>
                    <CardFooter className="pt-0">
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs text-gray-500">
                          {formatDate(entry.date)}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (confirm('Are you sure you want to delete this entry?')) {
                              deleteEntry(entry.id)
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle className="text-xl font-semibold">
                {editingEntry ? 'Edit Entry' : 'New Entry'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6 flex-1 overflow-y-auto">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Title
                </label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter entry title..."
                  className="text-base"
                />
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Content
                </label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="Write your thoughts here..."
                  className="min-h-[300px] text-base resize-none"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Mood</label>
                <Select value={formData.mood} onValueChange={(v) => setFormData(prev => ({ ...prev, mood: v }))}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select mood" />
                  </SelectTrigger>
                  <SelectContent>
                    {MOODS.map(m => (
                      <SelectItem key={m.value} value={m.value}>{m.value} {m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {editingEntry && (
                <div className="flex items-center gap-2 text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  Auto-save enabled - changes are saved automatically
                </div>
              )}
              {summary && (
                <div className="p-4 bg-gray-50 rounded-md text-sm text-gray-700 whitespace-pre-wrap">
                  {summary}
                </div>
              )}
            </div>
            <DialogFooter className="flex-shrink-0 flex justify-between pt-6 border-t">
              <div>
                {editingEntry && (
                  <Button
                    variant="destructive"
                    onClick={handleDelete}
                    className="mr-2"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                )}
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  className="px-6"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={!formData.title.trim() || !formData.content.trim()}
                  className="bg-blue-600 hover:bg-blue-700 px-6"
                >
                  {editingEntry ? 'Update' : 'Save'}
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}