'use client'
import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function ImageCarousel({ photos, name }: { photos: string[]; name: string }) {
  const [idx, setIdx] = useState(0)
  if (!photos.length) return <div className="w-full h-72 bg-stone-100 flex items-center justify-center text-stone-300 text-sm">Sin fotos</div>

  return (
    <div className="relative w-full h-80 bg-stone-100 overflow-hidden select-none">
      <img src={photos[idx]} alt={name} className="w-full h-full object-cover transition-opacity duration-300" />

      {photos.length > 1 && (
        <>
          <button onClick={() => setIdx(i => (i - 1 + photos.length) % photos.length)}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow transition">
            <ChevronLeft size={16} />
          </button>
          <button onClick={() => setIdx(i => (i + 1) % photos.length)}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow transition">
            <ChevronRight size={16} />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {photos.map((_, i) => (
              <button key={i} onClick={() => setIdx(i)}
                className={`w-2 h-2 rounded-full transition-all ${i === idx ? 'bg-white' : 'bg-white/50'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
