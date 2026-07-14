'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Upload, Trash2, FileDown } from 'lucide-react'
import type { BillingReport } from '@/types'
import { MONTH_NAMES } from '@/types'

export default function AdminBillingPage() {
  const params = useParams()
  const id = params.id as string
  const supabase = createClient()

  const [reports, setReports] = useState<BillingReport[]>([])
  const [aptName, setAptName] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), title: '' })
  const fileRef = useRef<HTMLInputElement>(null)

  async function load() {
    const [{ data: apt }, { data: reps }] = await Promise.all([
      supabase.from('apartments').select('name').eq('id', id).single(),
      supabase.from('billing_reports').select('*').eq('apartment_id', id).order('year', { ascending: false }).order('month', { ascending: false }),
    ])
    if (apt) setAptName(apt.name)
    if (reps) setReports(reps)
  }

  useEffect(() => { load() }, [id])

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')

    const path = `${id}/${form.year}-${String(form.month).padStart(2, '0')}-${Date.now()}.pdf`
    const { error: uploadError } = await supabase.storage.from('billing-pdfs').upload(path, file)
    if (uploadError) { setError(uploadError.message); setUploading(false); return }

    const { data: { publicUrl } } = supabase.storage.from('billing-pdfs').getPublicUrl(path)
    await supabase.from('billing_reports').insert({
      apartment_id: id,
      month: form.month,
      year: form.year,
      title: form.title || null,
      pdf_url: publicUrl,
    })

    await load()
    setUploading(false)
    setForm(f => ({ ...f, title: '' }))
    if (fileRef.current) fileRef.current.value = ''
  }

  async function deleteReport(report: BillingReport) {
    const path = report.pdf_url.split('/billing-pdfs/')[1]
    await supabase.storage.from('billing-pdfs').remove([decodeURIComponent(path)])
    await supabase.from('billing_reports').delete().eq('id', report.id)
    await load()
  }

  return (
    <div>
      <Link href={`/admin/apartamentos/${id}`} className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} />{aptName}
      </Link>

      <h1 className="text-2xl font-semibold text-stone-900 mb-8">Facturación — {aptName}</h1>

      {/* Subir nuevo informe */}
      <div className="bg-white rounded-xl border border-stone-200 p-6 mb-8">
        <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">Subir informe</h2>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Mes</label>
            <select value={form.month} onChange={e => setForm(f => ({ ...f, month: parseInt(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm">
              {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Año</label>
            <input type="number" value={form.year} onChange={e => setForm(f => ({ ...f, year: parseInt(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Título (opcional)</label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder={`Informe ${MONTH_NAMES[form.month - 1]} ${form.year}`}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
          </div>
        </div>

        {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg mb-4">{error}</p>}

        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50"
        >
          <Upload size={16} />
          {uploading ? 'Subiendo...' : 'Seleccionar PDF'}
        </button>
        <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={handleUpload} />
      </div>

      {/* Lista de informes */}
      {reports.length === 0 ? (
        <p className="text-stone-400 text-sm text-center py-10">No hay informes subidos aún.</p>
      ) : (
        <div className="space-y-2">
          {reports.map(report => (
            <div key={report.id} className="bg-white rounded-xl border border-stone-200 px-5 py-4 flex items-center gap-4">
              <div className="flex-1">
                <p className="font-medium text-stone-900">{report.title || `Informe ${MONTH_NAMES[report.month - 1]} ${report.year}`}</p>
                <p className="text-xs text-stone-400 mt-0.5">{MONTH_NAMES[report.month - 1]} {report.year}</p>
              </div>
              <a href={report.pdf_url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 transition-colors px-3 py-1.5 rounded-lg hover:bg-stone-100">
                <FileDown size={14} />Ver
              </a>
              <button onClick={() => deleteReport(report)}
                className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-700 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
