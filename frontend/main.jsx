import Editor from './Editor'
import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {FileText,Plus,Search,Layers,Users,Files,ArrowUpRight,ChevronDown,RefreshCw,PenLine} from 'lucide-react'
import {people,api,blank,preview} from './api'
import './style.css'

function App(){
  const [user,setUser]=useState(()=>localStorage.getItem('paper-user') in people?localStorage.getItem('paper-user'):'maya')
  const [docs,setDocs]=useState([]), [filter,filterBy]=useState('All documents')
  const [query,search]=useState(''), [active,open]=useState(null)
  const [busy,wait]=useState(false), [error,warn]=useState('')
  async function run(action){
    warn('');wait(true)
    try{await action()}catch(e){warn(e.message)}finally{wait(false)}
  }
  function load(as=user){
    run(async()=>setDocs(await api(as)))
  }
  useEffect(()=>{load()},[])
  function switchTo(next){
    localStorage.setItem('paper-user',next);setUser(next);setDocs([])
    filterBy('All documents');search('');load(next)
  }
  function create(title='Untitled document',content=blank){
    run(async()=>{
      const doc=await api(user,'','POST',{title,content})
      setDocs([doc,...docs]);open(doc)
    })
  }
  const tabs=[['All documents',Layers,docs],['My documents',Files,docs.filter(d=>d.owner===user)],
    ['Shared with me',Users,docs.filter(d=>d.owner!==user)]]
  const shown=tabs.find(t=>t[0]===filter)[2].filter(d=>d.title.toLowerCase().includes(query.toLowerCase()))
  if(active) return <Editor key={active.id} user={user} doc={active} close={()=>{open(null);load()}}/>
  return <>
    <header><div className="wrap row">
      <strong className="logo"><i><PenLine/></i>Paperdesk</strong>
      <label className="account"><small>Demo user</small><b>{user[0].toUpperCase()}</b>
        <select aria-label="Switch demo user" disabled={busy} value={user} onChange={e=>switchTo(e.target.value)}>
          {Object.entries(people).map(([id,name])=><option value={id} key={id}>{name}</option>)}
        </select><ChevronDown size={15}/>
      </label>
    </div></header>
    <main className="wrap">
      <div className="row hero"><div><div className="eyebrow">WORKSPACE</div>
        <h1>Documents</h1></div>
        <div className="actions">
          <button className="primary" disabled={busy} onClick={()=>create()}><Plus/>New document</button>
        </div>
      </div>
      <div className="row tools"><nav>{tabs.map(([label,Icon,list])=>
        <button key={label} aria-pressed={filter===label} onClick={()=>filterBy(label)}><Icon/>{label}<em>{list.length}</em></button>)}</nav>
        <label className="search"><Search/><input type="search" placeholder="Search by title" aria-label="Search by title" value={query} onChange={e=>search(e.target.value)}/></label>
        <button title="Refresh" aria-label="Refresh" disabled={busy} onClick={()=>load()}><RefreshCw/></button>
      </div>
      {error&&<p role="alert">{error} <button onClick={()=>load()}>Retry</button></p>}
      {busy?<div className="empty">Working…</div>:<div className="grid">{shown.map(doc=>
        <button key={doc.id} className="card" onClick={()=>open(doc)}>
          <div className="row"><i><FileText/></i><ArrowUpRight/></div>
          <h3>{doc.title}</h3><p>{preview(JSON.parse(doc.content))||'Empty document'}</p>
          <div className="row meta"><span>{doc.owner===user?'Owned by me':'From '+people[doc.owner]}</span>
            {new Date(doc.edited).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</div>
        </button>)}</div>}
      {!busy&&!shown.length&&!error&&<div className="empty"><div className="art"><FileText/></div>
        <h2>{query?'No matching documents':filter==='Shared with me'?'Nothing shared yet':'Start with a blank page'}</h2>
        <p>{query?'Try a different title.':filter==='Shared with me'?'Documents shared by other demo users will appear here.':'Create a document, then invite someone to edit it.'}</p>
        {!query&&filter!=='Shared with me'&&<button className="primary" onClick={()=>create()}><Plus/>Create a document</button>}
      </div>}
      <footer>Shared demo workspace · Use sample content only. Anyone can switch accounts.</footer>
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
