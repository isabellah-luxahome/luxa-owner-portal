'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Upload, Trash2, GripVertical } from 'lucide-react'
import type { ApartmentPhoto } from '@/types'

export default function AdminPhotosPage() {
  const params = useParams()
  const id = params.id as string
  const supabase = createClient()

  const [photos, setPhotos] = useState<ApartmentPhoto[]>([])
  const [aptName, setAptName] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  async function load() {
    const [{ data: apt }, { data: photos }] = await Promise.all([
      supabase.from('apartments').select('name').eq('id', id).single(),
      supabase.from('apartment_photos').select('*').eq('apartment_id', id).order('display_order'),
    ])
    if (apt) setAptName(apt.name)
    if (photos) setPhotos(photos)
  }

  useEffect(() => { load() }, [id])

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    setError('')

    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()
      const path = `${id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { error: uploadError } = await supabase.storage.from('apartment-photos').upload(path, file)
      if (uploadError) { setError(uploadError.message); setUploading(false); return }

      const { data: { publicUrl } } = supabase.storage.from('apartment-photos').getPublicUrl(path)
      await supabase.from('apartment_photos').insert({
        apartment_id: id,
        url: publicUrl,
        display_order: photos.length,
      })
    }

    await load()
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function deletePhoto(photo: ApartmentPhoto) {
    const path = photo.url.split('/apartment-photos/')[1]
    await supabase.storage.from('apartment-photos').remove([path])
    await supabase.from('apartment_photos').delete().eq('id', photo.id)
    await load()
  }

  return (
    <div>
      <Link href={`/admin/apartamentos/${id}`} className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} />{aptName}
      </Link>

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">Fotos</h1>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50"
        >
          <Upload size={16} />
          {uploading ? 'Subiendo...' : 'Subir fotos'}
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleUpload} />
      </div>

      {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg mb-4">{error}</p>}

      {photos.length === 0 ? (
        <div
          className="border-2 border-dashed border-stone-300 rounded-xl p-16 text-center cursor-pointer hover:border-stone-400 transition-colors"
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={32} className="mx-auto text-stone-300 mb-3" />
          <p className="text-stone-500 text-sm">Arrastra fotos aquí o haz clic para subir</p>
          <p className="text-stone-400 text-xs mt-1">JPG, PNG, WEBP</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {photos.map((photo, i) => (
            <div key={photo.id} className="group relative rounded-xl overflow-hidden bg-stone-100 aspect-video">
              <img src={photo.url} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => deletePhoto(photo)}
                  className="bg-red-600 text-white p-2 rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              {i === 0 && (
                <span className="absolute top-2 left-2 bg-stone-900 text-white text-xs px-2 py-0.5 rounded-full">Principal</span>
              )}
            </div>
          ))}
          <div
            className="border-2 border-dashed border-stone-300 rounded-xl aspect-video flex items-center justify-center cursor-pointer hover:border-stone-400 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={20} className="text-stone-400" />
          </div>
        </div>
      )}
    </div>
  )
}
