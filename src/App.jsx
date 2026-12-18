import React, { useEffect, useState } from 'react'
import { supabase, configured } from './supabase'
import { ArrowUpRight, ImagePlus, LockKeyhole, LogOut, Pencil, Trash2, X, ExternalLink, ShieldCheck, Images } from 'lucide-react'

const BUCKET = 'gallery'
const edgeRedirect = (id) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/redirect/${id}`

function App() {
  const [photos,setPhotos] = useState([])
  const [loading,setLoading] = useState(true)
  const [session,setSession] = useState(null)
  const [isAdmin,setIsAdmin] = useState(false)
  const [adminOpen,setAdminOpen] = useState(false)
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [authBusy,setAuthBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [editing,setEditing] = useState(null)
  const [title,setTitle] = useState('')
  const [target,setTarget] = useState('')
  const [file,setFile] = useState(null)
  const [saving,setSaving] = useState(false)

  async function loadGallery() {
    if (!configured) { setLoading(false); return }
    setLoading(true)
    const { data,error } = await supabase.rpc('public_gallery')
    if (error) setNotice(error.message)
    else setPhotos(data || [])
    setLoading(false)
  }

  async function checkAdmin(current) {
    if (!current) { setIsAdmin(false); return }
    const { data,error } = await supabase.from('admin_users').select('user_id').eq('user_id',current.user.id).maybeSingle()
    setIsAdmin(!error && Boolean(data))
  }

  useEffect(() => {
    if (!configured) return
    supabase.auth.getSession().then(({data}) => { setSession(data.session); checkAdmin(data.session) })
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,next) => {
      setSession(next); checkAdmin(next)
    })
    return () => subscription.unsubscribe()
  },[])
  useEffect(() => { loadGallery() },[])

  async function signIn(e) {
    e.preventDefault(); setAuthBusy(true); setNotice('')
    const {error} = await supabase.auth.signInWithPassword({email,password})
    if (error) setNotice(error.message)
    else { setAdminOpen(false); setPassword('') }
    setAuthBusy(false)
  }
  async function signOut() { await supabase.auth.signOut(); setIsAdmin(false); setNotice('Signed out.') }

  function startEdit(photo) {
    setEditing(photo); setTitle(photo.title || ''); setTarget(photo.redirect_url || ''); setFile(null)
    window.scrollTo({top:0,behavior:'smooth'})
  }
  function resetForm() { setEditing(null); setTitle(''); setTarget(''); setFile(null) }

  async function savePhoto(e) {
    e.preventDefault()
    if (!isAdmin) return
    if (!editing && !file) { setNotice('Please choose an image.'); return }
    try {
      const parsed = new URL(target)
      if (!['http:','https:'].includes(parsed.protocol)) throw new Error('Only http and https links are allowed.')
    } catch { setNotice('Enter a valid URL beginning with https:// or http://'); return }
    setSaving(true); setNotice('')
    try {
      let image_path = editing?.image_path
      if (file) {
        if (!file.type.startsWith('image/')) throw new Error('Please upload an image file.')
        if (file.size > 8 * 1024 * 1024) throw new Error('Image must be smaller than 8 MB.')
        const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g,'').toLowerCase()
        const path = `${crypto.randomUUID()}.${ext}`
        const {error:upErr} = await supabase.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type})
        if (upErr) throw upErr
        image_path = path
      }
      const payload = {title:title.trim() || null,redirect_url:target.trim(),image_path}
      if (editing) {
        const {error} = await supabase.from('photos').update(payload).eq('id',editing.id)
        if (error) throw error
        if (file && editing.image_path) await supabase.storage.from(BUCKET).remove([editing.image_path])
      } else {
        const {error} = await supabase.from('photos').insert(payload)
        if (error) throw error
      }
      resetForm(); await loadGallery(); setNotice(editing ? 'Photo updated.' : 'Photo published.')
    } catch(err) { setNotice(err.message || 'Something went wrong.') }
    setSaving(false)
  }

  async function deletePhoto(photo) {
    if (!confirm('Delete this photo?')) return
    const {error} = await supabase.from('photos').delete().eq('id',photo.id)
    if (error) setNotice(error.message)
    else { await supabase.storage.from(BUCKET).remove([photo.image_path]); await loadGallery(); setNotice('Photo deleted.') }
  }

  if (!configured) return <main className="setup"><div className="setup-card"><div className="brand-mark">RF</div><p className="eyebrow">SETUP REQUIRED</p><h1>Connect your Supabase project</h1><p>Add your project URL and anon key to a <code>.env</code> file. Then run the SQL in <code>supabase/schema.sql</code> and deploy the redirect function. Full steps are in README.md.</p></div></main>

  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#"><span className="brand-mark">RF</span><span>REDFRAME<span className="brand-dot">.</span></span></a><div className="top-actions">{isAdmin ? <><span className="admin-pill"><ShieldCheck size={14}/> ADMIN</span><button className="icon-btn" onClick={signOut} title="Sign out"><LogOut size={17}/></button></> : <button className="admin-login" onClick={()=>setAdminOpen(true)}><LockKeyhole size={15}/> Admin</button>}</div></header>
    <section className="hero"><div className="hero-glow"/><p className="eyebrow"><span/> CURATED VISUALS</p><h1>Discover the<br/><em>unexpected.</em></h1><p className="hero-copy">A collection of moments worth exploring.</p><div className="hero-line"><span>{String(photos.length).padStart(2,'0')} VISUALS</span><span>SCROLL TO EXPLORE ↓</span></div></section>
    <main className="gallery-wrap">
      {isAdmin && <section className="upload-panel"><div className="panel-heading"><div><p className="eyebrow">ADMIN WORKSPACE</p><h2>{editing ? 'Edit photo' : 'Add to the gallery'}</h2></div>{editing && <button className="icon-btn" onClick={resetForm}><X/></button>}</div>
        <form onSubmit={savePhoto} className="upload-form"><label className="file-drop"><ImagePlus size={25}/><strong>{file ? file.name : editing ? 'Choose a replacement image (optional)' : 'Choose an image'}</strong><span>JPG, PNG, WEBP · Max 8 MB</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>setFile(e.target.files?.[0] || null)}/></label>
          <div className="form-fields"><label>PHOTO TITLE <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Optional title"/></label><label>DESTINATION URL <input type="url" required value={target} onChange={e=>setTarget(e.target.value)} placeholder="https://example.com"/></label><div className="form-buttons"><button className="primary-btn" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Publish photo'} <ArrowUpRight size={16}/></button>{editing && <button type="button" className="secondary-btn" onClick={resetForm}>Cancel</button>}</div></div>
        </form>
      </section>}
      <div className="gallery-heading"><div><p className="eyebrow">THE COLLECTION</p><h2>Latest <em>frames</em></h2></div><span className="count-label">{photos.length} {photos.length===1?'PHOTO':'PHOTOS'}</span></div>
      {notice && <div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
      {loading ? <div className="empty-state">Loading gallery…</div> : photos.length===0 ? <div className="empty-state"><Images size={34}/><h3>No photos yet</h3><p>The gallery is waiting for its first upload.</p></div> :
        <div className="photo-grid">{photos.map((photo,index)=><article className="photo-card" key={photo.id} style={{'--delay':`${index*60}ms`}}><a className="photo-link" href={edgeRedirect(photo.id)} aria-label={`Open ${photo.title || 'photo'}`}><img src={supabase.storage.from(BUCKET).getPublicUrl(photo.image_path).data.publicUrl} alt={photo.title || 'Gallery photo'} loading="lazy"/><span className="photo-overlay"><span className="open-circle"><ArrowUpRight size={21}/></span></span></a><div className="photo-caption"><span>{photo.title || 'UNTITLED FRAME'}</span><span className="photo-index">{String(index+1).padStart(2,'0')}</span></div>{isAdmin && <div className="manage-row"><button onClick={()=>startEdit(photo)}><Pencil size={14}/> Edit</button><button onClick={()=>deletePhoto(photo)}><Trash2 size={14}/> Delete</button></div>}</article>)}</div>}
    </main>
    <footer><a className="brand" href="#"><span className="brand-mark">RF</span><span>REDFRAME<span className="brand-dot">.</span></span></a><span>MADE TO BE DISCOVERED.</span></footer>
    {adminOpen && <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setAdminOpen(false)}><section className="login-modal"><button className="modal-close" onClick={()=>setAdminOpen(false)}><X/></button><div className="brand-mark">RF</div><p className="eyebrow">RESTRICTED ACCESS</p><h2>Admin <em>login</em></h2><p className="muted">Sign in with your authorized administrator account.</p><form onSubmit={signIn}><label>EMAIL<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@example.com"/></label><label>PASSWORD<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label><button className="primary-btn" disabled={authBusy}>{authBusy?'Signing in…':'Sign in'} <ArrowUpRight size={16}/></button></form></section></div>}
  </div>
}
export default App