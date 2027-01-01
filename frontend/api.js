export const people = {maya:'Maya Chen', leo:'Leo Park', nina:'Nina Shah'}
export const blank = {type:'doc',content:[{type:'paragraph'}]}
export const base = (import.meta.env.VITE_API_URL || (import.meta.env.DEV?'http://localhost:8080':'')).replace(/\/$/,'')
export async function api(user, path='', method='GET', data) {
  const response = await fetch((base?base+'/api/documents'+path:'/api/store?path='+encodeURIComponent(path)),{
    method, headers:{'X-User':user,'Content-Type':'application/json'},
    body:data && JSON.stringify(data), cache:'no-store'
  })
  if (!response.ok) throw new Error(({
    403:'Only the owner can change access.',
    409:'The document changed or access expired. Copy your work before reopening it.',
    413:'Document too large. Shorten it and try again.',
    400:'Check the title and document content.'
  })[response.status] || 'Could not complete this request. Please retry.')
  const text=await response.text()
  return text ? JSON.parse(text) : null
}
export async function comments(user, documentId, method='GET', commentId='', body) {
  const path='/api/documents/'+documentId+'/comments'+(commentId?'/'+commentId:'')
  const response=await fetch(base+path,{method,headers:{'X-User':user,'Content-Type':'application/json'},body:body&&JSON.stringify(body),cache:'no-store'})
  if(!response.ok) throw new Error(response.status===403?'You do not have access to this document.':'Could not update comments.')
  const text=await response.text();return text?JSON.parse(text):null
}
export async function versions(user, documentId) {
  const response=await fetch(base+'/api/documents/'+documentId+'/versions',{headers:{'X-User':user},cache:'no-store'})
  if(!response.ok) throw new Error('Could not load version history.')
  return response.json()
}
export function preview(node) {
  if (node.text) return node.text
  return (node.content||[]).map(preview).join(node.type==='paragraph'?'':' ')
}
