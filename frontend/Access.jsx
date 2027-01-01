import React,{useState,useRef} from 'react'
import {UserPlus,X} from 'lucide-react'
import {api,people} from './api'
import './access.css'

export default function Access({id,user}){
  const dialog=useRef()
  const [list,setList]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
  async function update(person){
    const path='/'+id+'/editors'
    wait(true);warn('')
    try{
      if(person)await api(user,path+'/'+person,list.includes(person)?'DELETE':'PUT')
      setList(await api(user,path))
    }catch(e){warn(e.message)}finally{wait(false)}
  }
  return <>
    <button className="outline" onClick={()=>{dialog.current.showModal();setList(null);update()}}><UserPlus/>Share</button>
    <dialog ref={dialog} aria-labelledby="access-title">
      <div className="row"><h2 id="access-title">Share document</h2>
        <button aria-label="Close sharing" onClick={()=>dialog.current.close()}><X/></button></div>
      <p>Editors can change the title and content. Only you can manage access.</p>
      {error&&<p role="alert">{error}</p>}
      {!list&&busy&&<p>Checking access…</p>}
      {list&&<p className="access-summary">{list.length?`Shared with ${list.map(person=>people[person]).join(', ')}`:'Private · no editors yet'}</p>}
      {list&&Object.entries(people).map(([person,name])=>
        <div className="row person" key={person}>
          <strong>{name}</strong>
          {person===user?<small>Owner · You</small>:<>
            <small>{list.includes(person)?'Editor':'No access'}</small>
            <button className="outline" disabled={busy} onClick={()=>update(person)}>
              {list.includes(person)?'Remove':'Grant access'}</button></>}
        </div>)}
      <button className="primary" onClick={()=>dialog.current.close()}>Done</button>
    </dialog>
  </>
}
