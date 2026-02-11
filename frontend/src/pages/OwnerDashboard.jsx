import React, { useEffect, useState } from 'react'
import api from '../api'

export default function OwnerDashboard() {
    const [data, setData] = useState({ canteens: [] })
    const [additionalOwnerId, setAdditionalOwnerId] = useState('')
    const [lookupName, setLookupName] = useState(null)
    const [lookupLoading, setLookupLoading] = useState(false)
    const [lookupError, setLookupError] = useState(null)

    useEffect(() => { fetchOrders() }, [])

    async function fetchOrders() {
        try {
            const res = await api.get('/owner/orders/details')
            setData(res.data)
        } catch (err) { console.error(err); alert('Failed to fetch orders') }
    }

    async function setStatus(orderId, status) {
        await api.patch(`/owner/orders/${orderId}/status`, { status })
        fetchOrders()
    }

    return (
        <div className="container">
            <h2>Owner Dashboard</h2>

            <div className="card" style={{ marginBottom: 16 }}>
                <h3>Create New Canteen</h3>
                <form onSubmit={async (e) => {
                    e.preventDefault()
                    const fd = new FormData(e.target)
                    const body = { name: fd.get('name'), location: fd.get('location'), rating: fd.get('rating') ? Number(fd.get('rating')) : null }
                    if (additionalOwnerId) body.additional_owner_id = Number(additionalOwnerId)
                    try {
                        await api.post('/owner/canteen', body)
                        e.target.reset()
                        setAdditionalOwnerId('')
                        setLookupName(null)
                        fetchOrders()
                    } catch (err) {
                        console.error(err)
                        alert('Failed to create canteen')
                    }
                }}>
                    <label>Name</label>
                    <input name="name" required />
                    <label>Location</label>
                    <input name="location" required />
                    <label>Rating (optional)</label>
                    <input name="rating" type="number" step="0.1" min="0" max="5" />
                    <label>Additional Owner ID (optional)</label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input name="additional_owner_id" value={additionalOwnerId} onChange={e => { setAdditionalOwnerId(e.target.value); setLookupName(null); setLookupError(null) }} placeholder="owner id (number)" />
                        <button type="button" onClick={async () => {
                            if (!additionalOwnerId) { setLookupError('Enter owner id'); return }
                            setLookupLoading(true); setLookupError(null); setLookupName(null)
                            try {
                                const r = await api.get(`/owner/info/${additionalOwnerId}`)
                                setLookupName(r.data.owner.name + ' (' + r.data.owner.email + ')')
                            } catch (err) {
                                console.error(err)
                                setLookupError('Owner not found')
                            } finally { setLookupLoading(false) }
                        }}>{lookupLoading ? 'Looking...' : 'Lookup'}</button>
                    </div>
                    {lookupName && <div style={{ marginTop: 6, color: 'green' }}>Found: {lookupName}</div>}
                    {lookupError && <div style={{ marginTop: 6, color: 'red' }}>{lookupError}</div>}
                    <button type="submit">Create Canteen</button>
                </form>
            </div>
            {data.canteens.map(c => {
                const active = c.orders.filter(o => o.status !== 'Completed')
                const completed = c.orders.filter(o => o.status === 'Completed')
                return (
                    <div key={c.canteen_id} style={{ marginBottom: 16 }}>
                        <h3>{c.canteen_name} (Canteen #{c.canteen_id})</h3>

                        <section>
                            <h4>Active Orders</h4>
                            {active.length === 0 && <div className="card">No active orders</div>}
                            {active.map(o => (
                                <div className="card" key={o.order_id} style={{ marginBottom: 8 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <div>Order #{o.order_id} — <span className="status-badge">{o.status}</span></div>
                                        <div>Placed: {new Date(o.created_at).toLocaleString()}</div>
                                    </div>
                                    <div>User: {o.user_id} Total: ₹{o.total_price}</div>
                                    <div style={{ marginTop: 8 }}>
                                        <strong>Items:</strong>
                                        <ul>
                                            {o.items.map(it => (
                                                <li key={it.orderitem_id}>{it.name || 'Deleted item'} — {it.quantity} × ₹{it.price} = ₹{it.subtotal}</li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div style={{ marginTop: 8 }}>
                                        <button onClick={() => setStatus(o.order_id, 'Preparing')}>Preparing</button>
                                        <button onClick={() => setStatus(o.order_id, 'Ready')}>Ready</button>
                                        <button onClick={() => setStatus(o.order_id, 'Completed')}>Completed</button>
                                    </div>
                                </div>
                            ))}
                        </section>

                        <section style={{ marginTop: 12 }}>
                            <h4>Completed Orders</h4>
                            {completed.length === 0 && <div className="card">No completed orders</div>}
                            {completed.map(o => (
                                <div className="card" key={o.order_id} style={{ marginBottom: 8 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <div>Order #{o.order_id} — <span className="status-badge">{o.status}</span></div>
                                        <div>Placed: {new Date(o.created_at).toLocaleString()}</div>
                                    </div>
                                    <div>User: {o.user_id} Total: ₹{o.total_price}</div>
                                    <div style={{ marginTop: 8 }}>
                                        <strong>Items:</strong>
                                        <ul>
                                            {o.items.map(it => (
                                                <li key={it.orderitem_id}>{it.name || 'Deleted item'} — {it.quantity} × ₹{it.price} = ₹{it.subtotal}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            ))}
                        </section>
                    </div>
                )
            })}
        </div>
    )
}
