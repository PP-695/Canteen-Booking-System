import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api'

export default function OrderDetail() {
    const { id } = useParams()
    const [order, setOrder] = useState(null)
    const [loading, setLoading] = useState(true)
    const [canceling, setCanceling] = useState(false)

    async function load() {
        setLoading(true)
        try {
            const r = await api.get(`/orders/${id}`)
            setOrder(r.data)
        } catch (err) {
            console.error(err)
            alert('Failed to load order')
        } finally { setLoading(false) }
    }

    useEffect(() => { load() }, [id])

    if (loading) return <div className="container"><h3>Loading order...</h3></div>
    if (!order) return <div className="container"><h3>Order not found</h3></div>

    const isCancellable = order.status && !['Completed', 'Cancelled'].includes(order.status)
    const statusColor = (s) => {
        if (!s) return '#777'
        if (s === 'Completed') return '#2a9d8f'
        if (s === 'Cancelled') return '#9b2a2a'
        if (s === 'In Progress' || s === 'Preparing') return '#f4a261'
        return '#e76f51' // Placed / default
    }

    return (
        <div className="container">
            <h2>Order #{order.order_id}</h2>
            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <div>Canteen: <strong>{order.canteen_name || 'Deleted canteen'}</strong></div>
                        <div>Placed: {new Date(order.created_at).toLocaleString()}</div>
                        <div>Total: <strong>₹{order.total_price}</strong></div>
                    </div>
                    <div>
                        <span className="status-badge" style={{ background: statusColor(order.status) }}>{order.status}</span>
                    </div>
                </div>
                {isCancellable && (
                    <div style={{ marginTop: 12 }}>
                        <button onClick={async () => {
                            if (!confirm('Cancel this order?')) return
                            setCanceling(true)
                            try {
                                await api.post(`/orders/${id}/cancel`)
                                // reload
                                await load()
                            } catch (err) {
                                console.error(err)
                                alert('Failed to cancel order')
                            } finally { setCanceling(false) }
                        }} disabled={canceling}>{canceling ? 'Cancelling...' : 'Cancel Order'}</button>
                    </div>
                )}
            </div>

            <h3 style={{ marginTop: 12 }}>Items</h3>
            {order.items.length === 0 && <div>No items</div>}
            {order.items.map(it => (
                <div key={it.orderitem_id} className="card" style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div>{it.name}</div>
                        <div>{it.quantity} × ₹{it.price} = ₹{it.subtotal}</div>
                    </div>
                </div>
            ))}

            <div style={{ marginTop: 12 }}>
                <Link to="/orders">Back to Orders</Link>
            </div>
        </div>
    )
}
