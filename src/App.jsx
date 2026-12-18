import React,{useEffect,useState}from'react';
import{supabase,configured}from'./supabase';
import{Menu,Search,ShieldCheck,LockKeyhole,LogOut,Plus,ImagePlus,ExternalLink,Trash2,Pencil,X,Download,Grid3X3,ArrowUpRight}from'lucide-react';
const BUCKET='gallery';
const redirectUrl=id=>`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/redirect/${id}`;
export default function App(){
 const[items,setItems]=useState([]),[loading,setLoading]=useState(true),[session,setSession]=useState(null),[admin,setAdmin]=useState(false);
 const[loginOpen,setLoginOpen]=useState(false),[formOpen,setFormOpen]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const[file,setFile]=useState(null),[destination,setDestination]=useState(''),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[search,setSearch]=useState('');
 async function refresh(){if(!configured){setLoading(false);return}setLoading(true);const{data,error}=await supabase.rpc('public_gallery');if(error)setNotice(error.message);else setItems(data||[]);setLoading(false)}
 async function check(s){if(!s){setAdmin(false);return}const{data}=await supabase.from('admin_users').select('user_id').eq('user_id',s.user.id).maybeSingle();setAdmin(!!data)}
 useEffect(()=>{if(!configured)return;supabase.auth.getSession().then(({data})=>{setSession(data.session);check(data.session)});const{data:{subscription}}=supabase.auth.onAuthStateChange((_,s)=>{setSession(s);check(s)});return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{refresh()},[]);
 async function signIn(e){e.preventDefault();setBusy(true);const{error}=await supabase.auth.signInWithPassword({email,password});if(error)setNotice(error.message);else setLoginOpen(false);setBusy(false)}
 async function signOut(){await supabase.auth.signOut();setAdmin(false)}
 function openNew(){setEditing(null);setFile(null);setDestination('');setFormOpen(true)}
 function openEdit(item){setEditing(item);setFile(null);setDestination(item.redirect_url||'');setFormOpen(true)}
 async function save(e){e.preventDefault();if(!admin)return;if(!editing&&!file){setNotice('Please select a photo.');return}
  let parsed;try{parsed=new URL(destination);if(!['http:','https:'].includes(parsed.protocol))throw 0}catch{setNotice('Enter a valid http:// or https:// website link.');return}
  setBusy(true);setNotice('');
  try{let image_path=editing?.image_path;if(file){if(!file.type.startsWith('image/'))throw Error('Only image files are allowed.');if(file.size>8*1024*1024)throw Error('Image size must be under 8 MB.');const ext=(file.name.split('.').pop()||'jpg').replace(/[^a-z0-9]/gi,'').toLowerCase();image_path=`${crypto.randomUUID()}.${ext}`;const{error}=await supabase.storage.from(BUCKET).upload(image_path,file,{contentType:file.type});if(error)throw error}
   const payload={image_path,redirect_url:destination.trim(),title:null};
   if(editing){const{error}=await supabase.from('photos').update(payload).eq('id',editing.id);if(error)throw error;if(file&&editing.image_path)await supabase.storage.from(BUCKET).remove([editing.image_path])}
   else{const{error}=await supabase.from('photos').insert(payload);if(error)throw error}
   setFormOpen(false);setEditing(null);setFile(null);setDestination('');await refresh();setNotice(editing?'Photo link updated.':'Photo published successfully.');
  }catch(err){setNotice(err.message||'Upload failed.')}setBusy(false)
 }
 async function remove(item){if(!confirm('Delete this photo and its link?'))return;const{error}=await supabase.from('photos').delete().eq('id',item.id);if(error)setNotice(error.message);else{await supabase.storage.from(BUCKET).remove([item.image_path]);await refresh();setNotice('Photo deleted.')}}
 const filtered=items.filter(x=>(x.title||'').toLowerCase().includes(search.toLowerCase()));
 if(!configured)return <div className="setup"><h1>NILOY<span>.</span>HOLOGRAM</h1><h2>Supabase setup required</h2><p>Copy .env.example to .env and add your Supabase Project URL and anon key. Follow README.md to configure the database and redirect function.</p></div>;
 return <div className="site">
  <header className="header"><a className="logo" href="#"><span className="logo-icon">N</span><span>NILOY <b>HOLOGRAM</b><small>PHOTO LINK COLLECTION</small></span></a><div className="head-actions">{admin?<><span className="admin-tag"><ShieldCheck size={14}/> ADMIN</span><button className="head-btn" onClick={signOut}><LogOut size={16}/> <span>Logout</span></button></>:<button className="head-btn" onClick={()=>setLoginOpen(true)}><LockKeyhole size={15}/> Admin Login</button>}<button className="menu-btn" onClick={()=>admin?openNew():setLoginOpen(true)} aria-label="Admin menu">{admin?<Plus/>:<Menu/>}</button></div></header>
  <main className="main"><section className="welcome"><div className="welcome-copy"><div className="kicker"><span/> OFFICIAL PHOTO COLLECTION</div><h1>Explore the<br/><em>Hologram.</em></h1><p>Discover photos. Tap any image to visit its destination.</p></div><div className="orb"><div className="orb-core">NH</div></div></section>
   <section className="catalog"><div className="catalog-top"><div><div className="kicker">THE COLLECTION</div><h2>Explore <em>photos</em></h2></div><span className="total">{items.length} PHOTOS</span></div>
    <div className="searchbox"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search photos..."/></div>
    {admin&&<button className="add-photo" onClick={openNew}><ImagePlus size={18}/> Upload photo + link <Plus size={16}/></button>}
    {notice&&<div className="notice">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
    {loading?<div className="empty">Loading photos...</div>:filtered.length===0?<div className="empty"><Grid3X3 size={30}/><b>No photos available yet</b><span>New photos will appear here when published by the admin.</span></div>:
     <div className="cards">{filtered.map((item,i)=><article className="card" key={item.id}><a href={redirectUrl(item.id)} className="cover" aria-label="Open destination website"><img src={supabase.storage.from(BUCKET).getPublicUrl(item.image_path).data.publicUrl} alt="Photo" loading="lazy"/><span className="tap"><ArrowUpRight size={20}/></span></a><div className="card-bottom"><span><i/> PHOTO {String(i+1).padStart(2,'0')}</span><ExternalLink size={14}/></div>{admin&&<div className="admin-tools"><button onClick={()=>openEdit(item)}><Pencil size={14}/> Edit link/photo</button><button onClick={()=>remove(item)}><Trash2 size={14}/> Delete</button></div>}</article>)}</div>}
   </section>
  </main><footer><div className="logo mini"><span className="logo-icon">N</span><span>NILOY <b>HOLOGRAM</b></span></div><span>ONLY PHOTOS. ONE CLICK TO DESTINATION.</span></footer>
  {loginOpen&&<div className="overlay" onClick={e=>e.target===e.currentTarget&&setLoginOpen(false)}><section className="modal"><button className="close" onClick={()=>setLoginOpen(false)}><X/></button><div className="modal-icon"><LockKeyhole/></div><div className="kicker">RESTRICTED ACCESS</div><h2>Admin <em>Login</em></h2><p>Only the authorized administrator can upload photos and links.</p><form onSubmit={signIn}><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="Admin email"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Password"/></label><button className="primary" disabled={busy}>{busy?'Signing in...':'Sign in'} <ArrowUpRight size={17}/></button></form></section></div>}
  {formOpen&&<div className="overlay" onClick={e=>e.target===e.currentTarget&&setFormOpen(false)}><section className="modal upload-modal"><button className="close" onClick={()=>setFormOpen(false)}><X/></button><div className="modal-icon"><ImagePlus/></div><div className="kicker">ADMIN UPLOAD</div><h2>{editing?'Edit':'Upload'} <em>Photo</em></h2><p>Upload one photo and attach its destination website link.</p><form onSubmit={save}><label className="filebox"><ImagePlus size={24}/><b>{file?file.name:editing?'Choose replacement photo (optional)':'Choose photo'}</b><small>JPG, PNG, WEBP · Maximum 8 MB</small><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>setFile(e.target.files?.[0]||null)}/></label><label>Destination website link<input type="url" required value={destination} onChange={e=>setDestination(e.target.value)} placeholder="https://example.com"/></label><button className="primary" disabled={busy}>{busy?'Publishing...':editing?'Save changes':'Publish photo'} <ArrowUpRight size={17}/></button></form></section></div>}
 </div>
}