
import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {FileText,Plus,Search,Layers,Users,Files,Trash,Upload,ArrowUpRight,ChevronDown,RefreshCw,PenLine} from 'lucide-react'
import {people,api,blank,preview} from './api'
import './style.css'

const Editor=React.lazy(()=>import('./Editor'))
function App(){
  const [user,setUser]=useState(()=>Object.hasOwn(people,localStorage.getItem('paper-user'))?localStorage.getItem('paper-user'):'maya')
  const [docs,setDocs]=useState([]), [trash,setTrash]=useState([]), [filter,filterBy]=useState('All documents')
  const [query,search]=useState(''), [sort,setSort]=useState('edited'), [active,open]=useState(null)
  const [busy,wait]=useState(false), [error,warn]=useState('')
  async function run(action){
    warn('');wait(true)
    try{await action()}catch(e){warn(e.message)}finally{wait(false)}
  }
  function load(as=user){
    run(async()=>{setDocs(await api(as));setTrash(await api(as,'/trash'))})
  }
  useEffect(()=>{load()},[])
  function switchTo(next){
    localStorage.setItem('paper-user',next);setUser(next);setDocs([])
    filterBy('All documents');search('');load(next)
  }
  function create(title='Untitled document',content=blank){
    run(async()=>{
      const doc=await api(user,'','POST',{title,content})
      setDocs([doc,...docs]);search('');filterBy('My documents');open(doc)
    })
  }
  const picker=useRef()
  async function importFile(e){
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    if(!/\.txt$/i.test(file.name)||file.size>100*1024||!file.size){
      warn('Choose a nonempty UTF-8 .txt file up to 100 KB.');return
    }
    try{
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
      if(!text.trim()||text.includes('\0'))throw Error()
      const lines=text.split(/\r\n?|\n/)
      if(lines.length>2500){warn('Please use a file with 2,500 lines or fewer.');return}
      const paragraphs=lines.map(line=>line?
        {type:'paragraph',content:[{type:'text',text:line}]}:{type:'paragraph'})
      create(file.name.slice(0,-4).trim().slice(0,120)||'Imported document',{type:'doc',content:paragraphs})
    }catch{warn('This file could not be read. Choose a nonempty UTF-8 text file.')}
  }
  const tabs=[['All documents',Layers,docs],['My documents',Files,docs.filter(d=>d.owner===user)],
    ['Shared with me',Users,docs.filter(d=>d.owner!==user)]]
  if(filter==='Trash')tabs.push(['Trash',Trash,trash])
  const shown=tabs.find(t=>t[0]===filter)[2].filter(d=>d.title.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):new Date(b.edited)-new Date(a.edited))
  if(active) return <React.Suspense fallback={<p className="empty">Opening document…</p>}><Editor key={active.id} user={user} doc={active} close={()=>{open(null);load()}}/></React.Suspense>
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
          <input ref={picker} type="file" hidden accept=".txt,text/plain" onChange={importFile}/>
          <button disabled={busy} className="outline" title="UTF-8 · 100 KB maximum" onClick={()=>picker.current.click()}><Upload/>Import .txt</button>
          <button className="primary" disabled={busy} onClick={()=>create()}><Plus/>New document</button>
        </div>
      </div>
      <div className="row tools"><nav aria-label="Document filters">{tabs.map(([label,Icon,list])=>
        <button key={label} aria-pressed={filter===label} onClick={()=>filterBy(label)}><Icon/>{label}<em>{list.length}</em></button>)}</nav>
        <label className="search"><Search/><input type="search" placeholder="Search by title" aria-label="Search by title" value={query} onChange={e=>search(e.target.value)}/></label>
        <select aria-label="Sort documents" value={sort} onChange={e=>setSort(e.target.value)}><option value="edited">Recently edited</option><option value="title">Title A–Z</option></select>
        <button title="Refresh" aria-label="Refresh" disabled={busy} onClick={()=>load()}><RefreshCw/></button>
      </div>
      {error&&<p role="alert">{error} <button onClick={()=>load()}>Retry</button></p>}
      {busy?<div className="empty" role="status">Opening workspace…</div>:<div className="grid">{shown.map(doc=>
        <button key={doc.id} className={'card '+(doc.owner===user?'mine':'shared')} onClick={()=>filter!=='Trash'&&open(doc)}>
          <div className="row"><i>{doc.owner===user?<FileText/>:<Users/>}</i>
            <span className="tag">{doc.owner===user?'Mine':'Shared'}</span><ArrowUpRight/></div>
          <h3>{doc.title}</h3><p>{preview(JSON.parse(doc.content))||'Empty document'}</p>
          <div className="row meta"><span>{doc.owner===user?'Owned by me':'From '+people[doc.owner]}</span>
            <time dateTime={doc.edited}>Edited {new Date(doc.edited).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</time></div>
          {filter==='Trash'&&<span className="trash-actions"><button onClick={async e=>{e.stopPropagation();await api(user,'/'+doc.id+'/restore','PUT');load()}}>Restore</button><button onClick={async e=>{e.stopPropagation();if(confirm('Permanently delete this document?')){await api(user,'/'+doc.id+'/permanent','DELETE');load()}}}>Delete permanently</button></span>}
        </button>)}</div>}
      {!busy&&!shown.length&&!error&&<div className="empty"><div className="art"><FileText/></div>
        <h2>{query?'No matching documents':filter==='Shared with me'?'Nothing shared yet':'Start with a blank page'}</h2>
        <p>{query?'Try a different title.':filter==='Shared with me'?'Documents shared by other demo users will appear here.':'Create a document, then invite someone to edit it.'}</p>
        {!query&&filter==='Trash'&&<p>Deleted documents can be restored from the Trash list.</p>}
        {!query&&filter!=='Shared with me'&&filter!=='Trash'&&<button className="outline" onClick={()=>create()}><Plus/>Create a document</button>}
      </div>}
      <footer>Demo workspace · Anyone can switch accounts. Use sample content only.</footer>
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
