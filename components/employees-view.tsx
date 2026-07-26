'use client'

import React, { useState, useEffect } from 'react'
import {
  Search,
  Trash2,
  Save,
  Shield,
  User,
  Briefcase,
  MapPin,
  Camera,
  Clock,
  Smartphone,
  Wallet,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react'

const API_BASE = 'https://api.ganda.my.id'

const getToken = () =>
  typeof window !== 'undefined' ? localStorage.getItem('hris_token') : null

export default function EmployeesView() {
  const [employees, setEmployees] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterDepartment, setFilterDepartment] = useState('all')
  const [selectedEmp, setSelectedEmp] = useState<any | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [locations, setLocations] = useState<any[]>([])
  const [shifts, setShifts] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState('personal')
  const [userRole, setUserRole] = useState('viewer')

  const [formData, setFormData] = useState({
    name: '', department: '', position: '', branch: '', status: '',
    shift_id: '', shift_start: '08:00', shift_end: '17:00', grace_period: 15,
    phone: '', address: '', password: '', location_id: '',
    no_ktp: '', no_jkn: '', no_sipp: '', nopol: '', tanggal_masuk: '',
  })

  // Field payroll siap-isi (belum tersambung ke endpoint API — endpoint payroll belum tersedia)
  const [payrollData, setPayrollData] = useState({
    gaji_pokok: '', tunjangan_jabatan: '', tunjangan_transport: '',
    npwp: '', bank: '', no_rekening: '', nama_rekening: '',
  })

  const loadData = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/employees`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      const data = await res.json()
      setEmployees(data.data || [])
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    setUserRole(localStorage.getItem('hris_role') || 'viewer')
    loadData()
    fetch(`${API_BASE}/api/locations`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then((res) => res.json())
      .then((data) => setLocations(Array.isArray(data) ? data : []))

    // MENGAMBIL DATA MASTER SHIFT DARI SERVER
    fetch(`${API_BASE}/api/shifts`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then((res) => res.json())
      .then((data) => setShifts(Array.isArray(data) ? data : []))
  }, [])

  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      (emp.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.nik || '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus =
      filterStatus === 'all' || (emp.status || 'Active') === filterStatus
    const matchesDept =
      filterDepartment === 'all' || (emp.departemen || '') === filterDepartment
    return matchesSearch && matchesStatus && matchesDept
  })

  const departments = Array.from(new Set(employees.map((e) => e.departemen || '')))
    .filter(Boolean)
    .sort()

  const openProfile = (emp: any) => {
    setSelectedEmp(emp)
    setFormData({
      name: emp.full_name || '', department: emp.departemen || '',
      position: emp.jabatan || '', branch: emp.cabang || '',
      status: emp.status || 'Active',
      shift_id: emp.shift_id?.toString() || '',
      shift_start: emp.shift_start ? emp.shift_start.substring(0, 5) : '08:00',
      shift_end: emp.shift_end ? emp.shift_end.substring(0, 5) : '17:00',
      grace_period: parseInt(emp.grace_period) || 15,
      phone: emp.no_hp || '', address: emp.alamat || '',
      no_ktp: emp.no_ktp || '', no_jkn: emp.no_jkn || '',
      no_sipp: emp.no_sipp || '', nopol: emp.nopol || '',
      tanggal_masuk: emp.tanggal_masuk ? emp.tanggal_masuk.split('T')[0] : '',
      location_id: emp.location_id?.toString() || '', password: '',
    })
    setActiveTab('personal')
  }

  const closeProfile = () => setSelectedEmp(null)

  const handleSave = async () => {
    if (!selectedEmp) return
    setIsSaving(true)
    try {
      const payload = { ...formData, tanggal_masuk: formData.tanggal_masuk || null }
      const res = await fetch(`${API_BASE}/api/employees/${selectedEmp.nik}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        setSelectedEmp(null)
        loadData()
      } else alert('Gagal update data karyawan')
    } catch (e) {
      alert('Kesalahan koneksi')
    } finally {
      setIsSaving(false)
    }
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedEmp || !e.target.files || e.target.files.length === 0) return
    const file = e.target.files[0]
    if (file.size > 5 * 1024 * 1024) return alert('Ukuran file maksimal 5MB!')
    const formUpload = new FormData()
    formUpload.append('photo', file)
    try {
      const res = await fetch(
        `${API_BASE}/api/employees/${selectedEmp.nik}/upload-photo`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${getToken()}` },
          body: formUpload,
        },
      )
      const data = await res.json()
      if (data.success) {
        setSelectedEmp({ ...selectedEmp, photo_url: data.photo_url })
        loadData()
      }
    } catch (err) {
      alert('Kesalahan koneksi')
    }
  }

  const handleDeletePhoto = async () => {
    if (!selectedEmp || !selectedEmp.photo_url) return
    if (!window.confirm('Yakin ingin menghapus foto profil ini?')) return
    try {
      await fetch(`${API_BASE}/api/employees/${selectedEmp.nik}/photo`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      setSelectedEmp({ ...selectedEmp, photo_url: undefined })
      loadData()
    } catch (err) {
      alert('Kesalahan koneksi')
    }
  }

  const handleResetDevice = async () => {
    if (
      !window.confirm(
        `Yakin ingin mereset/melepas kunci HP untuk karyawan ${selectedEmp.full_name}?`,
      )
    )
      return
    try {
      const res = await fetch(
        `${API_BASE}/api/employees/${selectedEmp.nik}/reset-device`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${getToken()}` },
        },
      )
      if (res.ok) {
        alert('Kunci Perangkat HP berhasil dilepas.')
        setSelectedEmp({ ...selectedEmp, device_id: null })
        loadData()
      }
    } catch (e) {
      alert('Terjadi kesalahan koneksi.')
    }
  }

  const inputClass =
    'w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-800 bg-white placeholder:text-slate-400 outline-none transition-colors focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10'
  const labelClass = 'block text-xs font-medium text-slate-500 mb-1.5'

  const tabs = [
    { id: 'personal', label: 'Data Personal', icon: User },
    { id: 'karir', label: 'Karir', icon: Briefcase },
    { id: 'payroll', label: 'Payroll', icon: Wallet },
    { id: 'akses', label: 'Akses App', icon: Shield },
  ]

  const initials = (name: string) => (name || 'A').substring(0, 2).toUpperCase()

  /* ============ TAMPILAN PROFIL KARYAWAN (INLINE, TANPA MODAL) ============ */
  if (selectedEmp) {
    return (
      <div className="min-h-[80vh] bg-slate-50">
        <div className="mx-auto max-w-5xl px-6 py-10">
          {/* Breadcrumb / kembali */}
          <button
            onClick={closeProfile}
            className="mb-8 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-teal-600"
          >
            <ArrowLeft size={16} />
            Kembali ke Direktori
          </button>

          {/* Header profil */}
          <header className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              {selectedEmp.photo_url ? (
                <img
                  src={`${API_BASE}${selectedEmp.photo_url}`}
                  alt={`Foto ${formData.name}`}
                  className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-600 text-xl font-semibold text-white">
                  {initials(selectedEmp.full_name)}
                </div>
              )}
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
                  {formData.name}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  {formData.position || '-'} &middot; {formData.department || '-'}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-400">
                    NIK {selectedEmp.nik}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      formData.status === 'Active' || formData.status === 'PKWTT'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {formData.status || 'Active'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={closeProfile}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-700 disabled:opacity-60"
              >
                <Save size={15} />
                {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </header>

          {/* Tab horizontal */}
          <nav
            className="mt-10 flex gap-1 overflow-x-auto border-b border-slate-200"
            role="tablist"
            aria-label="Profil Karyawan"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <tab.icon size={15} />
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Konten tab */}
          <div className="py-10">
            {/* ---------- TAB DATA PERSONAL ---------- */}
            {activeTab === 'personal' && (
              <div className="space-y-10">
                <section>
                  <h2 className="text-sm font-semibold text-slate-900">Foto Profil</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Format JPG/PNG, maksimal 5MB.
                  </p>
                  <div className="mt-5 flex items-center gap-4">
                    <button
                      onClick={() => document.getElementById('photo-upload')?.click()}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
                    >
                      <Camera size={15} /> Unggah Foto Baru
                    </button>
                    {selectedEmp.photo_url && (
                      <button
                        onClick={handleDeletePhoto}
                        className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                      >
                        <Trash2 size={15} /> Hapus Foto
                      </button>
                    )}
                    <input
                      id="photo-upload"
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </div>
                </section>

                <section>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Identitas &amp; Kontak
                  </h2>
                  <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                    <div>
                      <label htmlFor="f-name" className={labelClass}>Nama Lengkap</label>
                      <input
                        id="f-name"
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="f-ktp" className={labelClass}>Nomor KTP</label>
                      <input
                        id="f-ktp"
                        type="text"
                        value={formData.no_ktp}
                        onChange={(e) => setFormData({ ...formData, no_ktp: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="f-phone" className={labelClass}>Nomor Telepon</label>
                      <input
                        id="f-phone"
                        type="text"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor="f-address" className={labelClass}>Alamat Domisili</label>
                      <textarea
                        id="f-address"
                        rows={3}
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        className={`${inputClass} resize-none`}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ---------- TAB KARIR ---------- */}
            {activeTab === 'karir' && (
              <div className="space-y-10">
                <section>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Informasi Kepegawaian
                  </h2>
                  <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                    <div>
                      <label htmlFor="f-join" className={labelClass}>
                        Tanggal Bergabung (Join Date)
                      </label>
                      <input
                        id="f-join"
                        type="date"
                        value={formData.tanggal_masuk}
                        onChange={(e) =>
                          setFormData({ ...formData, tanggal_masuk: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="f-status" className={labelClass}>Status Kepegawaian</label>
                      <select
                        id="f-status"
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className={inputClass}
                      >
                        <option value="Active">Active</option>
                        <option value="PKWTT">PKWTT</option>
                        <option value="Probation">Probation</option>
                        <option value="Resigned">Resigned</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="f-dept" className={labelClass}>Departemen</label>
                      <input
                        id="f-dept"
                        type="text"
                        value={formData.department}
                        onChange={(e) =>
                          setFormData({ ...formData, department: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="f-pos" className={labelClass}>Jabatan / Posisi</label>
                      <input
                        id="f-pos"
                        type="text"
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="f-branch" className={labelClass}>Unit Kerja / Cabang</label>
                      <input
                        id="f-branch"
                        type="text"
                        value={formData.branch}
                        onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="f-nopol" className={labelClass}>
                        Nopol Kendaraan Operasional
                      </label>
                      <input
                        id="f-nopol"
                        type="text"
                        value={formData.nopol}
                        onChange={(e) => setFormData({ ...formData, nopol: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>

                <section>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Clock size={15} className="text-teal-600" />
                    Pola Jadwal (Shift) Karyawan
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Pilih pola shift dari master data server.
                  </p>
                  <div className="mt-5 max-w-xl">
                    <label htmlFor="f-shift" className={labelClass}>Pola Shift Master</label>
                    <select
                      id="f-shift"
                      value={formData.shift_id}
                      onChange={(e) => {
                        const val = e.target.value
                        const shift = shifts.find((s) => s.id.toString() === val)
                        setFormData({
                          ...formData,
                          shift_id: val,
                          shift_start: shift ? shift.start_time : formData.shift_start,
                          shift_end: shift ? shift.end_time : formData.shift_end,
                          grace_period: shift ? shift.grace_period : formData.grace_period,
                        })
                      }}
                      className={inputClass}
                    >
                      <option value="">-- Pilih Pola Shift Master --</option>
                      {shifts.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.start_time} - {s.end_time})
                        </option>
                      ))}
                    </select>

                    {formData.shift_id ? (
                      <dl className="mt-5 grid grid-cols-3 gap-4">
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                          <dt className="text-[11px] text-slate-400">Jam Masuk</dt>
                          <dd className="mt-1 text-sm font-semibold text-slate-800">
                            {formData.shift_start}
                          </dd>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                          <dt className="text-[11px] text-slate-400">Jam Pulang</dt>
                          <dd className="mt-1 text-sm font-semibold text-slate-800">
                            {formData.shift_end}
                          </dd>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                          <dt className="text-[11px] text-slate-400">Toleransi Telat</dt>
                          <dd className="mt-1 text-sm font-semibold text-amber-600">
                            {formData.grace_period} Menit
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="mt-3 text-xs text-slate-400">
                        Jika dibiarkan kosong, karyawan ini menggunakan jadwal lama
                        (manual) yaitu {formData.shift_start} - {formData.shift_end}.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* ---------- TAB PAYROLL ---------- */}
            {activeTab === 'payroll' && (
              <div className="space-y-10">
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-xs text-amber-700">
                    Field payroll di bawah siap diisi, namun belum tersambung ke
                    server karena endpoint payroll belum tersedia di API.
                  </p>
                </div>

                <section>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Komponen Gaji
                  </h2>
                  <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                    <div>
                      <label htmlFor="p-gaji" className={labelClass}>Gaji Pokok (Rp)</label>
                      <input
                        id="p-gaji"
                        type="number"
                        placeholder="0"
                        value={payrollData.gaji_pokok}
                        onChange={(e) =>
                          setPayrollData({ ...payrollData, gaji_pokok: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="p-tj" className={labelClass}>Tunjangan Jabatan (Rp)</label>
                      <input
                        id="p-tj"
                        type="number"
                        placeholder="0"
                        value={payrollData.tunjangan_jabatan}
                        onChange={(e) =>
                          setPayrollData({ ...payrollData, tunjangan_jabatan: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="p-tt" className={labelClass}>Tunjangan Transport (Rp)</label>
                      <input
                        id="p-tt"
                        type="number"
                        placeholder="0"
                        value={payrollData.tunjangan_transport}
                        onChange={(e) =>
                          setPayrollData({ ...payrollData, tunjangan_transport: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="p-npwp" className={labelClass}>NPWP</label>
                      <input
                        id="p-npwp"
                        type="text"
                        placeholder="00.000.000.0-000.000"
                        value={payrollData.npwp}
                        onChange={(e) =>
                          setPayrollData({ ...payrollData, npwp: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>

                <section>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Rekening Pembayaran
                  </h2>
                  <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                    <div>
                      <label htmlFor="p-bank" className={labelClass}>Nama Bank</label>
                      <input
                        id="p-bank"
                        type="text"
                        placeholder="cth. BCA"
                        value={payrollData.bank}
                        onChange={(e) =>
                          setPayrollData({ ...payrollData, bank: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="p-rek" className={labelClass}>Nomor Rekening</label>
                      <input
                        id="p-rek"
                        type="text"
                        placeholder="0000000000"
                        value={payrollData.no_rekening}
                        onChange={(e) =>
                          setPayrollData({ ...payrollData, no_rekening: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor="p-nama-rek" className={labelClass}>
                        Nama Pemilik Rekening
                      </label>
                      <input
                        id="p-nama-rek"
                        type="text"
                        placeholder="Sesuai buku tabungan"
                        value={payrollData.nama_rekening}
                        onChange={(e) =>
                          setPayrollData({ ...payrollData, nama_rekening: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ---------- TAB AKSES APP ---------- */}
            {activeTab === 'akses' && (
              <div className="space-y-10">
                <section>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Akses Aplikasi Mobile
                  </h2>
                  <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                    <div>
                      <label htmlFor="f-loc" className={`${labelClass} flex items-center gap-1.5`}>
                        <MapPin size={12} /> Lokasi Absensi
                      </label>
                      <select
                        id="f-loc"
                        value={formData.location_id}
                        onChange={(e) =>
                          setFormData({ ...formData, location_id: e.target.value })
                        }
                        className={inputClass}
                      >
                        <option value="">-- Pilih Lokasi --</option>
                        {locations.map((loc: any) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="f-pass" className={labelClass}>Reset Sandi HP</label>
                      <input
                        id="f-pass"
                        type="password"
                        placeholder="Kosongkan jika tak diubah"
                        value={formData.password}
                        onChange={(e) =>
                          setFormData({ ...formData, password: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>

                <section>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Kunci Perangkat HP
                  </h2>
                  <div className="mt-5 flex items-start gap-5 rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                      <Smartphone size={22} />
                    </div>
                    <div className="flex-1">
                      {selectedEmp.device_id ? (
                        <div className="space-y-3">
                          <p className="text-sm text-slate-600">
                            Akun APK karyawan ini sedang terikat pada perangkat:
                          </p>
                          <p className="inline-block rounded-lg bg-slate-50 px-3 py-1.5 font-mono text-xs font-medium text-slate-700">
                            {selectedEmp.device_id}
                          </p>
                          <div>
                            <button
                              onClick={handleResetDevice}
                              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                            >
                              Lepas Kunci Perangkat
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500">
                          Karyawan ini belum login di aplikasi Android.
                        </p>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  /* ============ TAMPILAN DIREKTORI (LIST) ============ */
  return (
    <div className="min-h-[80vh] bg-slate-50">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Direktori Personalia
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {filteredEmployees.length} personalia aktif
          </p>
        </header>

        {/* Filter bar */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={15}
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Cari NIK atau nama..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${inputClass} pl-10`}
              aria-label="Cari karyawan"
            />
          </div>
          <select
            value={filterDepartment}
            onChange={(e) => setFilterDepartment(e.target.value)}
            className="min-w-[170px] rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-600 outline-none transition-colors focus:border-teal-500"
            aria-label="Filter departemen"
          >
            <option value="all">Semua Departemen</option>
            {departments.map((dept) => (
              <option key={String(dept)} value={String(dept)}>
                {String(dept)}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-600 outline-none transition-colors focus:border-teal-500"
            aria-label="Filter status"
          >
            <option value="all">Semua Status</option>
            <option value="Active">Active</option>
            <option value="PKWTT">PKWTT</option>
            <option value="Probation">Probation</option>
            <option value="Resigned">Resigned</option>
          </select>
        </div>

        {/* Daftar karyawan */}
        <ul className="mt-8 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {filteredEmployees.length === 0 && (
            <li className="px-6 py-16 text-center text-sm text-slate-400">
              Tidak ada karyawan yang cocok dengan pencarian.
            </li>
          )}
          {filteredEmployees.map((emp) => (
            <li key={emp.nik}>
              <button
                onClick={() => userRole === 'admin' && openProfile(emp)}
                disabled={userRole !== 'admin'}
                className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent"
              >
                {emp.photo_url ? (
                  <img
                    src={`${API_BASE}${emp.photo_url}`}
                    alt={emp.full_name}
                    className="h-11 w-11 rounded-xl border border-slate-100 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-xs font-semibold text-white">
                    {initials(emp.full_name)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {emp.full_name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    <span className="font-mono">{emp.nik}</span>
                    {emp.no_hp ? ` · ${emp.no_hp}` : ''}
                  </p>
                </div>
                <div className="hidden min-w-0 flex-1 md:block">
                  <p className="truncate text-sm text-slate-600">{emp.departemen}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-400">{emp.jabatan}</p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    emp.status === 'Active' || emp.status === 'PKWTT'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {emp.status || 'Active'}
                </span>
                {userRole === 'admin' && (
                  <ChevronRight size={16} className="shrink-0 text-slate-300" />
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
