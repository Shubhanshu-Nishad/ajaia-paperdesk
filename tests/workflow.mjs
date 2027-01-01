import assert from 'node:assert/strict'
const origin=process.env.API_URL||'http://127.0.0.1:8080'
const hosted=process.env.BLOB_DEMO==='1'
async function request(user,method,path='',data,status=200){
  const route=hosted?'/api/store?path='+encodeURIComponent(path):'/api/documents'+path
  const response=await fetch(origin+route,{method,headers:{'Content-Type':'application/json','X-User':user},
    body:data&&JSON.stringify(data)})
  const text=await response.text()
  assert.equal(response.status,status,method+' '+path+' '+response.status+' '+text.slice(0,80))
  return text&&JSON.parse(text)
}
const draft={title:'Editorial checklist',content:{type:'doc',content:[{type:'paragraph',
  content:[{type:'text',marks:[{type:'bold'}],text:'Review the launch brief.'}]}]}}
await request('maya','POST','',{...draft,title:' '},400)
await request('guest','GET','',null,400)
const doc=await request('maya','POST','',draft,201)
const path='/'+doc.id
const find=async user=>(await request(user,'GET')).find(d=>d.id===doc.id)
assert.equal(await find('leo'),undefined)
const update={...draft,revision:doc.revision,title:'Launch checklist'}
await request('leo','PUT',path,update,409)
await request('maya','PUT',path+'/editors/leo')
await request('leo','PUT',path+'/editors/nina',null,403)
assert.equal((await find('leo')).owner,'maya')
await request('leo','PUT',path,update)
await request('maya','PUT',path,update,409)
const saved=await find('maya')
assert.equal(saved.title,update.title)
assert.deepEqual(JSON.parse(saved.content),draft.content)
await request('maya','DELETE',path+'/editors/leo')
assert.equal(await find('leo'),undefined)
console.log('PASS: validation, ownership, grant, shared edits, formatting, stale writes, revocation')
