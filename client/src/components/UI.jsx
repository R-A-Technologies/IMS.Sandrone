import React from 'react';
import { Search, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  block = false,
  className = '',
  ...props
}) {
  return (
    <button
      {...props}
      className={`btn btn-${variant} ${block ? 'btn-block' : ''} ${className}`}
    >
      {children}
    </button>
  );
}
export function PageHeader({ eyebrow, title, subtitle, action }) {
  return <div className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}
export function StatusBadge({ status='pending' }) {
  return <span className={`status status-${status}`}>{status}</span>;
}
export function StatCard({ label, value, change, icon: Icon }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span>{Icon && <Icon size={18}/>}</div><strong>{value}</strong><small>{change}</small></div>;
}
export function DataTable({ columns, rows, onRowClick, empty='No records found' }) {
  const [query,setQuery]=React.useState(''); const [page,setPage]=React.useState(1);
  const filtered=rows.filter(row=>JSON.stringify(row).toLowerCase().includes(query.toLowerCase()));
  const pages=Math.max(1,Math.ceil(filtered.length/8)); const visible=filtered.slice((page-1)*8,page*8);
  React.useEffect(()=>setPage(1),[query]);
  return <div className="table-card"><div className="table-tools"><div className="searchbox"><Search size={16}/><input placeholder="Search records..." value={query} onChange={e=>setQuery(e.target.value)}/></div><span>{filtered.length} records</span></div>
    <div className="table-scroll"><table><thead><tr>{columns.map(c=><th key={c.key}>{c.label}</th>)}</tr></thead><tbody>
    {visible.map((row,i)=><tr key={row._id||i} onClick={()=>onRowClick?.(row)}>{columns.map(c=><td key={c.key}>{c.render?c.render(row):row[c.key] ?? '—'}</td>)}</tr>)}
    {!visible.length&&<tr><td colSpan={columns.length} className="empty">{empty}</td></tr>}</tbody></table></div>
    <div className="pagination"><span>Page {page} of {pages}</span><div><button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}><ChevronLeft size={16}/></button><button onClick={()=>setPage(p=>Math.min(pages,p+1))} disabled={page===pages}><ChevronRight size={16}/></button></div></div>
  </div>;
}
export function CommentPanel({ internId, comments, onSend, title='Conversation' }) {
  const [body,setBody]=React.useState('');
  return <section className="panel comment-panel"><div className="panel-title"><div><span className="eyebrow">COLLABORATION</span><h3>{title}</h3></div><MessageCircle size={19}/></div>
    <div className="comment-list">{comments.map(c=><div className="comment" key={c._id}><div className="avatar">{c.author?.name?.[0]||'U'}</div><div><b>{c.author?.name||'User'}</b><small>{new Date(c.createdAt).toLocaleString()}</small><p>{c.body}</p></div></div>)}{!comments.length&&<p className="muted">No messages yet. Start the conversation.</p>}</div>
    <form onSubmit={e=>{e.preventDefault();if(body.trim()){onSend(body);setBody('')}}} className="comment-form"><input value={body} onChange={e=>setBody(e.target.value)} placeholder="Write a constructive comment..."/><Button type="submit">Send</Button></form>
  </section>;
}
