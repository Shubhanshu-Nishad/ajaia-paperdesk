import React,{useState,useEffect,useRef} from 'react'
import {EditorContent,useEditor,useEditorState} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {Printer,Download,History,ArrowLeft,Save,Trash,Copy,Undo2,Redo2,Bold,Italic,Underline,Heading1,Heading2,List,ListOrdered,MessageSquare,Send,Trash2,Check} from 'lucide-react'
import {api,comments,versions,people} from './api'
import './editor.css'
import Access from './Access'

const actions=[
  ['Undo',Undo2,'undo'],['Redo',Redo2,'redo'],
  ['Heading 1',Heading1,'toggleHeading','heading',{level:1}],
  ['Heading 2',Heading2,'toggleHeading','heading',{level:2}],
  ['Bold',Bold,'toggleBold','bold'],['Italic',Italic,'toggleItalic','italic'],
  ['Underline',Underline,'toggleUnderline','underline'],
  ['Bulleted list',List,'toggleBulletList','bulletList'],
  ['Numbered list',ListOrdered,'toggleOrderedList','orderedList']
]

function Toolbar({editor}){
  const active=useEditorState({editor,selector:({editor:e})=>
    actions.map(([,,,mark,opts])=>mark?e.isActive(mark,opts):false)})
  return <div className="bar" role="group" aria-label="Formatting">
    {actions.map(([label,Icon,method,mark,opts],i)=>
      <button key={label} type="button" title={label} aria-label={label}
        className={active[i]?'on':''} aria-pressed={mark?active[i]:undefined}
        onMouseDown={e=>e.preventDefault()}
        onClick={()=>editor.chain().focus()[method](opts).run()}><Icon/></button>)}
    <button title="Print or save as PDF" aria-label="Print or save as PDF" onClick={()=>window.print()}><Printer/></button>
  </div>
}

function downloadFile(name,type,data){
  const url=URL.createObjectURL(new Blob([data],{type}))
  const link=document.createElement('a');link.href=url;link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),0)
}
function markdown(node){
  if(!node)return ''
  if(node.type==='text')return node.text||''
  const text=(node.content||[]).map(markdown).join('')
  if(node.type==='heading')return '#'.repeat(node.attrs?.level||1)+' '+text+'\n\n'
  if(node.type==='paragraph')return text+'\n\n'
  if(node.type==='bulletList'||node.type==='orderedList')return (node.content||[]).map((item,i)=>(node.type==='orderedList'?`${i+1}. `:'- ')+markdown(item).trim()+'\n').join('')+'\n'
  if(node.type==='listItem')return (node.content||[]).map(markdown).join('').trim()
  if(node.type==='hardBreak')return '\n'
  return text
}

export default function Editor({user,doc,close}){
  const [title,setTitle]=useState(doc.title),[dirty,change]=useState(false)
  const [saving,setSaving]=useState(false),[error,warn]=useState('')
  const [commentItems,setCommentItems]=useState([]),[history,setHistory]=useState([])
  const [comment,setComment]=useState(''),[suggestion,setSuggestion]=useState(false),[showComments,setShowComments]=useState(false),[showHistory,setShowHistory]=useState(false),[showHelp,setShowHelp]=useState(false)
  const revision=useRef(doc.revision),version=useRef(0),lock=useRef(false)
  function modified(){version.current++;change(true)}
  const editor=useEditor({
    extensions:[StarterKit.configure({link:false,heading:{levels:[1,2]}})],
    content:JSON.parse(doc.content),
    editorProps:{attributes:{'aria-label':'Document body',role:'textbox','aria-multiline':'true'}},
    onUpdate:modified
  })
  async function save(){
    if(lock.current||!dirty)return
    if(!title.trim()){document.querySelector('.title input')?.focus();warn('Give the document a title before saving.');return}
    lock.current=true;setSaving(true);warn('')
    const snapshot=version.current
    try{
      const saved=await api(user,'/'+doc.id,'PUT',{
        title:title.trim(),content:editor.getJSON(),revision:revision.current
      })
      revision.current=saved.revision
      if(snapshot===version.current){setTitle(saved.title);change(false)}
    }catch(e){warn(e.message)}finally{lock.current=false;setSaving(false)}
  }
  useEffect(()=>{
    function protect(e){if(dirty){e.preventDefault();e.returnValue=true}}
    function shortcut(e){if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();save()}}
    window.addEventListener('beforeunload',protect)
    window.addEventListener('keydown',shortcut)
    return ()=>{window.removeEventListener('beforeunload',protect);window.removeEventListener('keydown',shortcut)}
  })
  useEffect(()=>{if(!dirty||saving)return;const timer=setTimeout(()=>save(),1200);return()=>clearTimeout(timer)},[dirty,version.current])
  function leave(){if(!dirty||confirm('Discard unsaved edits?'))close()}
  useEffect(()=>{comments(user,doc.id).then(setCommentItems).catch(e=>warn(e.message));versions(user,doc.id).then(setHistory).catch(()=>{})},[user,doc.id])
  async function addComment(e){e.preventDefault();const text=comment.trim();if(!text)return;try{const next=await comments(user,doc.id,'POST','',{body:(suggestion?'[Suggestion] ':'')+text});setCommentItems(items=>[...items,next]);setComment('');setSuggestion(false)}catch(e){warn(e.message)}}
  async function restore(version){if(!confirm('Restore this saved version? Your current unsaved changes will be replaced.'))return;try{const saved=await api(user,'/'+doc.id,'PUT',{title:version.title,content:JSON.parse(version.content),revision:revision.current});editor.commands.setContent(JSON.parse(saved.content));setTitle(saved.title);revision.current=saved.revision;change(false);setHistory(await versions(user,doc.id))}catch(e){warn(e.message+' The document may have changed; refresh history and try again.')}}
  async function acceptSuggestion(item){const text=item.body.replace(/^\[Suggestion\]\s*/,'');editor.chain().focus().insertContent(text).run();await removeComment(item.id);change(true)}
  async function deleteDocument(){if(!confirm(`Delete “${title}”? This cannot be undone.`))return;try{await api(user,'/'+doc.id,'DELETE');close()}catch(e){warn(e.message)}}
  async function duplicateDocument(){try{await api(user,'','POST',{title:`Copy of ${title}`.slice(0,120),content:editor.getJSON()});close()}catch(e){warn(e.message)}}
  async function removeComment(id){try{await comments(user,doc.id,'DELETE',id);setCommentItems(items=>items.filter(item=>item.id!==id))}catch(e){warn(e.message)}}
  function exportDocument(format){
    const safe=(title.trim()||'document').replace(/[\\/:*?"<>|]/g,'-')
    try{if(format==='json') downloadFile(`${safe}.json`,'application/json',JSON.stringify({title:title.trim(),content:editor.getJSON()},null,2));else if(format==='md') downloadFile(`${safe}.md`,'text/markdown;charset=utf-8',markdown(editor.getJSON()).trim()+'\n');else downloadFile(`${safe}.txt`,'text/plain;charset=utf-8',editor.getText({blockSeparator:'\n\n'}))}catch(e){warn('Export failed. Please try again.')}
  }
  return <main className="editor">
    <header><div className="row">
      <button disabled={saving} onClick={leave} aria-label="Back to documents" title="Back to documents"><ArrowLeft/></button>
      <div className="title">
        <input aria-label="Document title" maxLength={120} value={title}
          onChange={e=>{setTitle(e.target.value);modified()}}/>
        <small>{doc.owner===user?'Owned by me':'From '+people[doc.owner]} · <span role="status">{saving?'Saving…':dirty?'Unsaved changes':'Saved'}</span></small>
      </div>
      {doc.owner===user&&<Access id={doc.id} user={user}/>}
      <button className={showHistory?'on':''} aria-label="Version history" title="Version history" onClick={()=>setShowHistory(!showHistory)}><History/></button>
      <button aria-label="Keyboard shortcuts" title="Keyboard shortcuts" onClick={()=>setShowHelp(true)}>?</button>
      <div className="export-actions"><button aria-label="Export document" title="Export document"><Download/></button><div className="export-menu"><button onClick={()=>exportDocument('txt')}>Download .txt</button><button onClick={()=>exportDocument('json')}>Download .json</button><button onClick={()=>exportDocument('md')}>Download Markdown</button></div></div>
      <button className={showComments?'on':''} aria-pressed={showComments} title="Comments" aria-label="Comments" onClick={()=>setShowComments(!showComments)}><MessageSquare/>{commentItems.length>0&&<span className="comment-count">{commentItems.length}</span>}</button>
      <button className="primary" disabled={!dirty||saving} onClick={save}><Save/>{error&&dirty?'Retry':'Save'}</button>
      {doc.owner===user&&<button className="danger" aria-label="Delete document" title="Delete document" onClick={deleteDocument}><Trash/></button>}
      <button aria-label="Duplicate document" title="Duplicate document" onClick={duplicateDocument}><Copy/></button>
    </div></header>
    {editor&&<Toolbar editor={editor}/>}
    {dirty&&doc.owner===user&&<div className="save-hint">Autosaving shortly · Ctrl / ⌘ + S to save now</div>}
    {error&&<div role="alert">{error}</div>}
    {showHelp&&<div className="shortcut-help" role="dialog"><div><h2>Keyboard shortcuts</h2><p><kbd>Ctrl/⌘</kbd> + <kbd>S</kbd> Save document</p><p><kbd>Esc</kbd> Close dialogs</p><button className="primary" onClick={()=>setShowHelp(false)}>Close</button></div></div>}
    <div className={(showComments||showHistory)?'editor-layout with-comments':'editor-layout'}><div className="paper"><h1 className="print-title">{title}</h1><EditorContent editor={editor}/></div>
      {showHistory&&<aside className="comments history-panel" aria-label="Version history"><div className="comments-head"><div><b>Version history</b><small>Previous saved versions</small></div><span>{history.length}</span></div><div className="comment-list">{!history.length?<p className="comment-empty">No previous versions yet. Save an edit to create one.</p>:history.map(v=><article className="comment" key={v.id}><div className="comment-author"><b>Revision {v.revision}</b><time>{new Date(v.created).toLocaleString()}</time></div><p>{v.title}</p><button className="outline" onClick={()=>restore(v)}>Restore</button></article>)}</div></aside>}
      {showComments&&<aside className="comments" aria-label="Comments"><div className="comments-head"><div><b>Comments</b><small>Shared review notes</small></div><span>{commentItems.length}</span></div>
        <div className="comment-list">{commentItems.length===0?<p className="comment-empty">No comments yet. Add one to start a review.</p>:commentItems.map(item=><article className="comment" key={item.id}><div className="comment-author"><b>{people[item.author]||item.author}</b><time>{new Date(item.created).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</time>{item.author===user&&<button aria-label={'Delete comment by '+item.author} onClick={()=>removeComment(item.id)}><Trash2/></button>}</div><p>{item.body}</p>{item.body.startsWith('[Suggestion]')&&<button className="outline" onClick={()=>acceptSuggestion(item)}><Check/>Accept suggestion</button>}</article>)}</div>
        <form className="comment-form" onSubmit={addComment}><label className="suggestion-toggle"><input type="checkbox" checked={suggestion} onChange={e=>setSuggestion(e.target.checked)}/> Suggestion mode</label><textarea aria-label="New comment" placeholder={suggestion?'Describe text to insert…':'Leave a review note…'} maxLength={500} value={comment} onChange={e=>setComment(e.target.value)}/><button className="primary" disabled={!comment.trim()}><Send/>{suggestion?'Add suggestion':'Add comment'}</button></form>
      </aside>}
    </div>
  </main>
}
