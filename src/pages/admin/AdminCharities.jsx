import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Heart, Plus, Edit2, Trash2, Star, Save,
  X, Globe, Calendar, Image, Upload, Link
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'

const EMPTY_FORM = {
  name: '', description: '', image_url: '', website_url: '',
  upcoming_events: '', featured: false, active: true,
}

export default function AdminCharities() {
  const [charities, setCharities]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [showForm, setShowForm]     = useState(false)
  const [editingId, setEditingId]   = useState(null)
  const [form, setForm]             = useState(EMPTY_FORM)
  const [saving, setSaving]         = useState(false)
  const [uploading, setUploading]   = useState(false)
  const [imageMode, setImageMode]   = useState('url') // 'url' | 'upload'
  const [toast, setToast]           = useState(null)

  useEffect(() => { loadCharities() }, [])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadCharities = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('charities')
        .select('*')
        .order('featured', { ascending: false })
        .order('name')
      if (error) throw error
      setCharities(data || [])
    } catch (err) {
      showToast('Failed to load charities: ' + err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const openAddForm = () => {
    setEditingId(null); setForm(EMPTY_FORM)
    setImageMode('url'); setShowForm(true)
  }

  const openEditForm = (charity) => {
    setEditingId(charity.id)
    setForm({
      name:             charity.name || '',
      description:      charity.description || '',
      image_url:        charity.image_url || '',
      website_url:      charity.website_url || '',
      upcoming_events:  (charity.upcoming_events || []).join('\n'),
      featured:         charity.featured || false,
      active:           charity.active ?? true,
    })
    setImageMode('url'); setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false); setEditingId(null)
    setForm(EMPTY_FORM); setImageMode('url')
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }))
  }

  /* ── Upload image from device ── */
  const handleImageUpload = async (file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { showToast('Image must be under 5MB', 'error'); return }
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) { showToast('Only JPG, PNG or WebP allowed', 'error'); return }

    setUploading(true)
    try {
      const ext = file.name.split('.').pop().toLowerCase()
      const filePath = `charities/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('charity-images')
        .upload(filePath, file, { upsert: true, contentType: file.type })

      if (uploadError) {
        // Bucket may not exist — show helpful message
        if (uploadError.message?.includes('not found') || uploadError.message?.includes('Bucket')) {
          showToast('Storage bucket not set up. Run the storage SQL first, or use Image URL instead.', 'error')
        } else {
          showToast('Upload failed: ' + uploadError.message, 'error')
        }
        return
      }

      const { data: urlData } = supabase.storage
        .from('charity-images')
        .getPublicUrl(filePath)

      setForm(f => ({ ...f, image_url: urlData.publicUrl }))
      showToast('✅ Image uploaded!')
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error')
    } finally {
      setUploading(false)
    }
  }

  /* ── Save charity ── */
  const saveCharity = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { showToast('Name is required', 'error'); return }
    setSaving(true)
    try {
      const payload = {
        name:             form.name.trim(),
        description:      form.description.trim(),
        image_url:        form.image_url.trim(),
        website_url:      form.website_url.trim(),
        upcoming_events:  form.upcoming_events
          .split('\n').map(s => s.trim()).filter(Boolean),
        featured:         form.featured,
        active:           form.active,
      }

      if (editingId) {
        const { error } = await supabase.from('charities').update(payload).eq('id', editingId)
        if (error) throw error
        showToast('✅ Charity updated!')
      } else {
        const { error } = await supabase.from('charities').insert(payload)
        if (error) throw error
        showToast('✅ Charity added!')
      }
      closeForm()
      await loadCharities()
    } catch (err) {
      console.error('saveCharity error:', err)
      showToast(err.message || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleFeatured = async (charity) => {
    const { error } = await supabase.from('charities').update({ featured: !charity.featured }).eq('id', charity.id)
    if (error) { showToast('Failed: ' + error.message, 'error'); return }
    showToast(charity.featured ? 'Removed from featured' : '⭐ Set as featured!')
    await loadCharities()
  }

  const toggleActive = async (charity) => {
    const { error } = await supabase.from('charities').update({ active: !charity.active }).eq('id', charity.id)
    if (error) { showToast('Failed: ' + error.message, 'error'); return }
    showToast(charity.active ? 'Charity deactivated' : '✅ Charity activated!')
    await loadCharities()
  }

  const deleteCharity = async (id) => {
    if (!confirm('Delete this charity? This cannot be undone.')) return
    const { error } = await supabase.from('charities').delete().eq('id', id)
    if (error) { showToast('Failed: ' + error.message, 'error'); return }
    showToast('Charity deleted')
    await loadCharities()
  }

  return (
    <AdminLayout>
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-white font-semibold text-sm max-w-sm ${toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Heart size={30} className="text-pink-500" /> Charity Management
            </h1>
            <p className="text-gray-500 mt-1">Add, edit, feature and manage partner charities</p>
          </div>
          <button onClick={openAddForm} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Add Charity
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total',    value: charities.length,                    color: 'text-pink-600' },
            { label: 'Active',   value: charities.filter(c => c.active).length,   color: 'text-green-600' },
            { label: 'Featured', value: charities.filter(c => c.featured).length, color: 'text-amber-600' },
          ].map(s => (
            <div key={s.label} className="card text-center p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Add/Edit Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
              onClick={e => e.target === e.currentTarget && closeForm()}>
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

                {/* Modal header */}
                <div className="flex items-center justify-between p-5 border-b">
                  <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Heart size={20} className="text-pink-500" />
                    {editingId ? 'Edit Charity' : 'Add New Charity'}
                  </h2>
                  <button onClick={closeForm} className="p-2 hover:bg-gray-100 rounded-lg">
                    <X size={20} className="text-gray-500" />
                  </button>
                </div>

                <form onSubmit={saveCharity} className="p-5 space-y-4">
                  {/* Name */}
                  <div>
                    <label className="label">Charity Name *</label>
                    <input name="name" value={form.name} onChange={handleChange}
                      className="input-field" placeholder="e.g. Children's Health Foundation" required />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="label">Description</label>
                    <textarea name="description" value={form.description} onChange={handleChange}
                      className="input-field h-20 resize-none"
                      placeholder="Brief description of the charity's mission..." />
                  </div>

                  {/* Image — URL or Upload toggle */}
                  <div>
                    <label className="label flex items-center gap-1">
                      <Image size={14} /> Charity Image
                    </label>

                    {/* Toggle */}
                    <div className="flex gap-2 mb-3">
                      <button type="button"
                        onClick={() => setImageMode('url')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${imageMode === 'url' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                        <Link size={12} /> Paste URL
                      </button>
                      <button type="button"
                        onClick={() => setImageMode('upload')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${imageMode === 'upload' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                        <Upload size={12} /> Upload from Device
                      </button>
                    </div>

                    {imageMode === 'url' ? (
                      <input name="image_url" value={form.image_url} onChange={handleChange}
                        className="input-field" placeholder="https://images.unsplash.com/..." />
                    ) : (
                      <label className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors ${uploading ? 'border-gray-300 bg-gray-50' : 'border-primary-300 hover:border-primary-500 bg-primary-50'}`}>
                        {uploading ? (
                          <><LoadingSpinner size="sm" /><span className="text-sm text-gray-500">Uploading...</span></>
                        ) : (
                          <>
                            <Upload size={24} className="text-primary-500" />
                            <span className="text-sm font-semibold text-primary-700">Click to upload image</span>
                            <span className="text-xs text-gray-400">JPG, PNG or WebP · Max 5MB</span>
                          </>
                        )}
                        <input type="file" accept="image/*" className="hidden"
                          onChange={e => handleImageUpload(e.target.files[0])} disabled={uploading} />
                      </label>
                    )}

                    {/* Image preview */}
                    {form.image_url && (
                      <div className="mt-2 relative">
                        <img src={form.image_url} alt="preview"
                          className="w-full h-36 object-cover rounded-xl shadow-sm"
                          onError={e => e.target.style.display = 'none'} />
                        <button type="button"
                          onClick={() => setForm(f => ({ ...f, image_url: '' }))}
                          className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600">
                          <X size={12} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Website */}
                  <div>
                    <label className="label flex items-center gap-1"><Globe size={14} /> Website URL</label>
                    <input name="website_url" value={form.website_url} onChange={handleChange}
                      className="input-field" placeholder="https://example.com" />
                  </div>

                  {/* Events */}
                  <div>
                    <label className="label flex items-center gap-1">
                      <Calendar size={14} /> Upcoming Events (one per line)
                    </label>
                    <textarea name="upcoming_events" value={form.upcoming_events}
                      onChange={handleChange} className="input-field h-20 resize-none"
                      placeholder={"Golf Day - June 2026\nAnnual Gala - September 2026"} />
                  </div>

                  {/* Checkboxes */}
                  <div className="flex items-center gap-6 py-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" name="featured" checked={form.featured}
                        onChange={handleChange} className="w-4 h-4 accent-primary-600" />
                      <span className="text-sm font-semibold text-gray-700">⭐ Featured on homepage</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" name="active" checked={form.active}
                        onChange={handleChange} className="w-4 h-4 accent-primary-600" />
                      <span className="text-sm font-semibold text-gray-700">✅ Active (visible to users)</span>
                    </label>
                  </div>

                  {/* Buttons */}
                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={closeForm} className="flex-1 btn-secondary">
                      Cancel
                    </button>
                    <button type="submit" disabled={saving || uploading}
                      className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-50">
                      {saving
                        ? <><LoadingSpinner size="sm" /> Saving...</>
                        : <><Save size={16} /> {editingId ? 'Update Charity' : 'Add Charity'}</>}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Charities grid */}
        {loading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : charities.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <Heart size={40} className="mx-auto mb-3 opacity-30" />
            <p>No charities yet. Add your first charity above.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {charities.map((charity, i) => (
              <motion.div key={charity.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`card p-0 overflow-hidden ${!charity.active ? 'opacity-60' : ''}`}>

                {/* Image */}
                <div className="relative h-40">
                  {charity.image_url ? (
                    <img src={charity.image_url} alt={charity.name}
                      className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
                      <Heart size={32} className="text-primary-400" />
                    </div>
                  )}
                  <div className="absolute top-2 left-2 flex gap-1">
                    {charity.featured && (
                      <span className="bg-amber-500 text-white text-xs px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                        <Star size={10} /> Featured
                      </span>
                    )}
                    {!charity.active && (
                      <span className="bg-gray-600 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
                        Inactive
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-gray-900 mb-1">{charity.name}</h3>
                  <p className="text-sm text-gray-500 line-clamp-2 mb-3">{charity.description}</p>

                  {charity.upcoming_events?.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs font-semibold text-gray-600 mb-1 flex items-center gap-1">
                        <Calendar size={11} /> Events
                      </div>
                      {charity.upcoming_events.slice(0, 2).map((ev, j) => (
                        <div key={j} className="text-xs text-gray-500">• {ev}</div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 mt-3">
                    <button onClick={() => openEditForm(charity)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 text-xs font-semibold">
                      <Edit2 size={13} /> Edit
                    </button>
                    <button onClick={() => toggleFeatured(charity)}
                      className={`flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold ${
                        charity.featured
                          ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                      <Star size={13} /> {charity.featured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button onClick={() => toggleActive(charity)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold ${
                        charity.active
                          ? 'bg-red-50 text-red-600 hover:bg-red-100'
                          : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>
                      {charity.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button onClick={() => deleteCharity(charity.id)}
                      className="px-3 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg">
                      <Trash2 size={13} />
                    </button>
                  </div>
                  {/* Visit website */}
                  {charity.website_url && (
                    <a href={charity.website_url} target="_blank" rel="noopener noreferrer"
                      className="mt-2 flex items-center justify-center gap-1.5 w-full px-3 py-2 bg-gray-50 text-gray-600 hover:bg-primary-50 hover:text-primary-700 rounded-lg text-xs font-semibold transition-colors border border-gray-200">
                      <Globe size={13} /> Visit Website
                    </a>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
