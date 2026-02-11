import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'

export default function Orders() {
    const [active, setActive] = useState([])
    const [completed, setCompleted] = useState([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)

    async function load() {
        setLoading(true)
        try {
            const r = await api.get('/orders')
            setActive(r.data.active || [])
            setCompleted(r.data.completed || [])
        } catch (err) {
            console.error(err)
            alert('Failed to load orders')
        } finally { setLoading(false) }
    }

    useEffect(() => { load() }, [])

    if (loading) return <div className="container"><h3>Loading orders...</h3></div>

    return (
        <div className="container">
            <h2>My Orders</h2>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={async () => { setRefreshing(true); await load(); setRefreshing(false) }} disabled={refreshing}>{refreshing ? 'Refreshing...' : 'Refresh'}</button>
            </div>

            <section>
                <h3>Active Orders</h3>
                {active.length === 0 && <div>No active orders</div>}
                {active.map(o => (
                    <div key={o.order_id} className="card" style={{ marginBottom: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div><strong>#{o.order_id}</strong> — {o.canteen_name || 'Deleted canteen'}</div>
                                <div>Total: ₹{o.total_price}</div>
                                <div>Placed: {new Date(o.created_at).toLocaleString()}</div>
                            </div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <span className="status-badge">{o.status}</span>
                                <Link to={`/orders/${o.order_id}`}>View</Link>
                            </div>
                        </div>
                    </div>
                ))}
            </section>

            <section style={{ marginTop: 16 }}>
                <h3>Completed Orders</h3>
                {completed.length === 0 && <div>No completed orders</div>}
                {completed.map(o => (
                    <div key={o.order_id} className="card" style={{ marginBottom: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div><strong>#{o.order_id}</strong> — {o.canteen_name}</div>
                                <div>Total: ₹{o.total_price}</div>
                                <div>Placed: {new Date(o.created_at).toLocaleString()}</div>
                            </div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <span className="status-badge">{o.status}</span>
                                <Link to={`/orders/${o.order_id}`}>View</Link>
                            </div>
                        </div>
                    </div>
                ))}
            </section>
        </div>
    )
}
