'use client'

import { useState } from 'react'

export default function Home() {
  const [code, setCode] = useState('')

const checkCode = async () => {
  const cleanCode = code.trim().toUpperCase()

  const res = await fetch(
    `https://znxkejgystdbhaauhghm.supabase.co/rest/v1/access_codes?select=*&code=eq.${encodeURIComponent(cleanCode)}`,
    {
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
      },
    }
  )

  const data = await res.json()

  if (Array.isArray(data) && data.length > 0) {
   localStorage.setItem('zmovie_login', 'true')
window.location.href = '/dashboard'
  } else {
    alert('Kode tidak valid ❌')
  }
}

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center">
      <div className="bg-zinc-900 p-8 rounded-2xl w-[350px] border border-zinc-700">
        <h1 className="text-3xl font-bold text-center mb-2">
          ZMOVIE PREMIUM
        </h1>

        <p className="text-zinc-400 text-center mb-6">
          Masukkan kode akses premium
        </p>

        <input
          type="text"
          placeholder="Contoh: ZMOVIE-PREMIUM-001"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 outline-none"
        />

        <button
          onClick={checkCode}
          className="w-full mt-4 bg-yellow-500 hover:bg-yellow-400 text-black font-bold p-3 rounded-xl"
        >
          MASUK
        </button>
      </div>
    </main>
  )
}