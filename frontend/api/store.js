// Same HTTP contract as Spring for the hosted demo. One bounded, private workspace.
// The ETag protects the whole read/modify/write cycle, including grant changes.
import {get,put,head} from '@vercel/blob'
import {randomUUID} from 'node:crypto'
const key='paperdesk/workspace.json'
const members=['maya','leo','nina']
const visible=({editors,...doc})=>doc

export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  const fail=status=>res.status(status).json({status})
  const user=req.headers['x-user']
  if(!members.includes(user))return fail(400)
  const path=req.query.path||''
  const method=req.method
  const newId=randomUUID()
  for(let attempt=0;attempt<3;attempt++){
   try{
    // Read the canonical storage validator before the body. A compressed
    // GET representation may have a different HTTP validator.
    const current=method==='GET'?null:await head(key).catch(e=>{
      if(e.constructor.name==='BlobNotFoundError')return null
      throw e
    })
    const file=await get(key,{access:'private',useCache:false})
    const docs=file?JSON.parse(await new Response(file.stream).text()):[]
    if(method!=='GET' && !!file!==!!current)throw new Error('Conflict')
    const canSee=d=>d.owner===user||d.editors.includes(user)
    if(!path&&method==='GET'){
      return res.json(docs.filter(canSee).map(visible).sort((a,b)=>b.edited.localeCompare(a.edited)))
    }
    const [,id,section,target]=path.split('/')
    let doc=docs.find(d=>d.id===id)
    if(section==='editors'){
      if(!doc||doc.owner!==user)return fail(403)
      if(method==='GET')return res.json(doc.editors)
      if(!members.includes(target)||target===user)return fail(400)
      if(method==='PUT')doc.editors=[...new Set([...doc.editors,target])]
      else if(method==='DELETE')doc.editors=doc.editors.filter(u=>u!==target)
      else return fail(405)
    }else{
      const {title,content,revision}=req.body||{}
      if(typeof title!=='string'||!title.trim()||title.length>120||
         content?.type!=='doc'||!Array.isArray(content.content))return fail(400)
      const data=JSON.stringify(content)
      if(data.length>600000)return fail(413)
      if(method==='POST'&&!path){
        if(docs.some(d=>d.id===newId))return res.status(201).json(visible(docs.find(d=>d.id===newId)))
        doc={id:newId,owner:user,editors:[],revision:0}
        docs.push(doc)
      }else if(method==='PUT'&&id){
        if(!doc||!canSee(doc)||doc.revision!==revision)return fail(409)
      }else return fail(405)
      Object.assign(doc,{title:title.trim(),content:data,revision:doc.revision+1,edited:new Date().toISOString()})
    }
    const json=JSON.stringify(docs)
    if(Buffer.byteLength(json)>3000000)return fail(413)
    await put(key,json,{access:'private',addRandomSuffix:false,contentType:'application/octet-stream',
      ...(file?{allowOverwrite:true,ifMatch:current.etag}:{})})
    return res.status(method==='POST'?201:200).json(section?null:visible(doc))
   }catch(e){
    const conflict=/Precondition|Conflict|412|etag mismatch/i.test(e.name+' '+e.message)
    const code=conflict?'conflict':/rate|429/i.test(e.message)?'throttled':'storage'
    console.error('workspace',method,code,e.constructor.name,attempt)
    if(attempt===2)return fail(conflict?409:503)
    // Reread the workspace and revalidate access/revision before retrying.
    await new Promise(done=>setTimeout(done,600*(attempt+1)))
   }
  }
}
