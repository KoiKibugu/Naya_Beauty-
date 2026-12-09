import React, { useEffect, useState } from 'react'
import axios from 'axios'

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState(null)
  async function submit(e) {
    e.preventDefault()
    try {
      const res = await axios.post('http://localhost:3000/api/auth/login', { username, password })
      onLogin(res.data.user)
    } catch (e) { setErr(e.response?.data?.error || 'Login failed') }
  }
  return (
    <form onSubmit={submit} style={{maxWidth:320}}>
      <h3>Login</h3>
      {err && <div style={{color:'red'}}>{err}</div>}
      <div>
        <input placeholder="username" value={username} onChange={e=>setUsername(e.target.value)} />
      </div>
      <div>
        <input placeholder="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
      </div>
      <button type="submit">Login</button>
    </form>
  )
}

function StockAdjust({ products, onDone }){
  const [productId, setProductId] = useState(products[0]?.id || '')
  const [type, setType] = useState('received')
  const [qty, setQty] = useState(0)
  const [reason, setReason] = useState('')
  async function submit(){
    let q = Number(qty)
    if (type !== 'received') q = -Math.abs(q)
    await axios.post('http://localhost:3000/api/stock-movements', { product_id: Number(productId), movement_type: type, quantity: q, reason })
    setQty(0); setReason(''); onDone()
  }
  return (
    <div>
      <select value={productId} onChange={e=>setProductId(e.target.value)}>
        {products.map(p=> <option key={p.id} value={p.id}>{p.name} (Stock:{p.quantity})</option>)}
      </select>
      <select value={type} onChange={e=>setType(e.target.value)}>
        <option value="received">Stock Received</option>
        <option value="out">Stock Out</option>
        <option value="damaged">Damaged</option>
        <option value="adjustment">Adjustment</option>
      </select>
      <input type="number" value={qty} onChange={e=>setQty(e.target.value)} />
      <input placeholder="reason" value={reason} onChange={e=>setReason(e.target.value)} />
      <button onClick={submit}>Apply</button>
    </div>
  )
}

export default function App() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [user, setUser] = useState(null)
  const [cashiers, setCashiers] = useState([])
  const [activeCashier, setActiveCashier] = useState(null)
  const [printHtml, setPrintHtml] = useState(null)
  const [auditLogs, setAuditLogs] = useState([])

  useEffect(() => { fetchMe(); fetchProducts() }, [])

  useEffect(() => { if (user) fetchCashiers() }, [user])

  async function fetchCashiers() {
    try {
      const res = await axios.get('http://localhost:3000/api/users?role=cashier')
      setCashiers(res.data)
      if (!activeCashier && res.data.length) setActiveCashier(res.data[0])
    } catch (e) { console.error(e) }
  }

  async function fetchAuditLogs() {
    try { const r = await axios.get('http://localhost:3000/api/audit-logs'); setAuditLogs(r.data) } catch(e){console.error(e)}
  }

  async function fetchMe() {
    const res = await axios.get('http://localhost:3000/api/auth/me')
    setUser(res.data.user)
  }

  async function fetchProducts() {
    const res = await axios.get('http://localhost:3000/api/products')
    setProducts(res.data)
  }

  function addToCart(p) {
    setCart(prev => {
      const found = prev.find(i => i.product_id === p.id)
      if (found) return prev.map(i => i.product_id === p.id ? { ...i, quantity: i.quantity + 1 } : i)
      return [...prev, { product_id: p.id, name: p.name, unit_price: p.selling_price, quantity: 1 }]
    })
  }

  function qtyChange(item, delta) {
    setCart(prev => prev.map(i => i.product_id === item.product_id ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i))
  }

  async function checkout() {
    if (!user) return alert('Please login')
    const cashierId = activeCashier ? activeCashier.id : user.id
    const payload = { cashier_id: cashierId, items: cart.map(i => ({ product_id: i.product_id, unit_price: i.unit_price, quantity: i.quantity })), payments: [{ method: 'cash', amount: cart.reduce((s,i)=>s+i.unit_price*i.quantity,0) }] }
    const res = await axios.post('http://localhost:3000/api/sales', payload)
    setCart([])
    fetchProducts()
    // show print preview
    try {
      const pid = res.data.sale.saleId
      const p = await axios.post('http://localhost:3000/api/print/receipt', { sale_id: pid })
      setPrintHtml(p.data.html)
    } catch (e) { console.error('print preview failed', e) }
  }

  if (!user) return <Login onLogin={setUser} />

  return (
    <div className="app">
      <div style={{padding:8, display:'flex', gap:12, alignItems:'center'}}>
        <div>Logged in as: <b>{user.full_name}</b> (<i>{user.username}</i>)</div>
        <button onClick={async ()=>{await axios.post('http://localhost:3000/api/auth/logout'); setUser(null)}}>Logout</button>
        <div style={{marginLeft:20}}>
          <label>Active Cashier: </label>
          <select value={activeCashier?.id || ''} onChange={e=>{ const c = cashiers.find(x=>x.id===Number(e.target.value)); setActiveCashier(c) }}>
            {cashiers.map(c => <option key={c.id} value={c.id}>{c.full_name || c.username}</option>)}
          </select>
        </div>
        <div style={{marginLeft:'auto'}}>
          <button onClick={fetchAuditLogs}>Refresh Audit Logs</button>
        </div>
      </div>
      <div style={{display:'flex', width:'100%'}}>
        <div className="products" style={{flex:2}}>
          <h2>Products</h2>
          {products.map(p => (
            <div key={p.id} className="product">
              <div>{p.name}</div>
              <div>KES {p.selling_price}</div>
              <div>Stock: {p.quantity}</div>
              <button onClick={() => addToCart(p)}>Add</button>
            </div>
          ))}
        </div>
        <div className="cart" style={{flex:1}}>
          <h2>Cart</h2>
          {cart.map(i => (
            <div key={i.product_id} className="cart-item">
              <div>{i.name}</div>
              <div>{i.quantity} × KES {i.unit_price}</div>
              <div>
                <button onClick={() => qtyChange(i, -1)}>-</button>
                <button onClick={() => qtyChange(i, 1)}>+</button>
              </div>
            </div>
          ))}
          <div className="total">TOTAL KES {cart.reduce((s,i)=>s+i.unit_price*i.quantity,0)}</div>
          <button onClick={checkout} disabled={cart.length===0}>Complete Sale</button>

          <div style={{marginTop:16}}>
            <h3>Stock Adjustment</h3>
            <StockAdjust products={products} onDone={()=>{fetchProducts(); fetchAuditLogs()}} />
          </div>

          <div style={{marginTop:16}}>
            <h3>Audit Logs</h3>
            <div style={{maxHeight:200, overflow:'auto', fontSize:12}}>
              {auditLogs.map(a=> (
                <div key={a.id}>{a.created_at} — {a.action} — {a.entity}#{a.entity_id} — {a.details}</div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {printHtml && (
        <div style={{position:'fixed', right:20, top:20, background:'#fff', border:'1px solid #ddd', padding:12, zIndex:40}}>
          <div dangerouslySetInnerHTML={{__html: printHtml}} />
          <div style={{marginTop:8}}>
            <button onClick={()=>{ window.print() }}>Print</button>
            <button onClick={()=>setPrintHtml(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}
