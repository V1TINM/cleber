import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { History, ChevronDown, ChevronUp, Printer, MessageCircle, Trash2 } from 'lucide-react'

interface TransactionItem {
    id: string
    quantity: number
    unit_price: number
    total: number
    division_factor: number | null
    unit_price_divided: number | null
    products: { name: string; common_unit: string } | null
}

interface Transaction {
    id: string
    supplier_name: string
    date: string
    total_amount: number
    status: string
    created_at: string
    transaction_items: TransactionItem[]
}

export default function HistoryPage() {
    const [transactions, setTransactions] = useState<Transaction[]>([])
    const [expandedId, setExpandedId] = useState<string | null>(null)
    const [toast, setToast] = useState('')

    useEffect(() => { loadTransactions() }, [])

    const loadTransactions = async () => {
        const { data } = await supabase
            .from('transactions')
            .select('*, transaction_items(*, products(name, common_unit))')
            .order('created_at', { ascending: false })

        if (data) setTransactions(data as Transaction[])
    }

    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(''), 3000)
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que quer excluir esse pedido?')) return
        await supabase.from('transaction_items').delete().eq('transaction_id', id)
        await supabase.from('transactions').delete().eq('id', id)
        showToast('🗑️ Pedido excluído!')
        loadTransactions()
    }

    const generateWhatsAppText = (t: Transaction) => {
        const date = new Date(t.created_at).toLocaleDateString('pt-BR')
        let text = `📋 *Pedido ${t.supplier_name || 'Sem Nome'}* - ${date}\n`
        text += `─────────────────\n`

        t.transaction_items.forEach(item => {
            const prodName = item.products?.name || 'Produto'
            const unit = item.products?.common_unit || ''
            text += `${item.quantity} ${unit}  ${prodName}   R$ ${item.unit_price.toFixed(2)} = *R$ ${item.total.toFixed(2)}*`
            if (item.division_factor && item.unit_price_divided) {
                text += `  (d/${item.division_factor} = R$ ${item.unit_price_divided.toFixed(2)}/un)`
            }
            text += '\n'
        })

        text += `─────────────────\n`
        text += `*TOTAL: R$ ${t.total_amount.toFixed(2)}*`

        navigator.clipboard.writeText(text)
        showToast('📋 Copiado para o WhatsApp!')
    }

    const formatDate = (d: string) => {
        return new Date(d).toLocaleDateString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        })
    }

    return (
        <div>
            <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                <History size={28} color="var(--blue)" />
                <h2 style={{ fontSize: 24, fontWeight: 800 }}>Histórico de Pedidos</h2>
                <span className="badge badge-blue" style={{ marginLeft: 8 }}>{transactions.length} pedidos</span>
            </div>

            {transactions.length === 0 && (
                <div className="card" style={{ textAlign: 'center', padding: 60, color: 'var(--gray-400)' }}>
                    <History size={48} style={{ margin: '0 auto 16px' }} />
                    <p style={{ fontSize: 18, fontWeight: 600 }}>Nenhum pedido salvo ainda.</p>
                    <p style={{ fontSize: 14 }}>Seus pedidos finalizados aparecerão aqui.</p>
                </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {transactions.map(t => (
                    <div key={t.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                        {/* Header Row */}
                        <div
                            className="history-header"
                            style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '16px 20px', cursor: 'pointer', gap: 12
                            }}
                            onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                                {expandedId === t.id ? <ChevronUp size={20} style={{ flexShrink: 0 }} /> : <ChevronDown size={20} style={{ flexShrink: 0 }} />}
                                <div style={{ minWidth: 0 }}>
                                    <div className="history-header-name" style={{ fontWeight: 700, fontSize: 18, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.supplier_name || 'Sem Nome'}</div>
                                    <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>
                                        {formatDate(t.created_at)} • {t.transaction_items.length} itens
                                    </div>
                                </div>
                            </div>
                            <div className="history-header-total" style={{ fontWeight: 900, fontSize: 22, color: 'var(--green)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                R$ {Number(t.total_amount).toFixed(2)}
                            </div>
                        </div>

                        {/* Expanded Details */}
                        {expandedId === t.id && (
                            <div style={{ borderTop: '1px solid var(--gray-200)' }}>
                                <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>QTD</th>
                                                <th>Unidade</th>
                                                <th>Mercadoria</th>
                                                <th className="text-right">Custo Un.</th>
                                                <th className="text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {t.transaction_items.map(item => (
                                                <tr key={item.id}>
                                                    <td style={{ fontWeight: 700 }}>{item.quantity}</td>
                                                    <td><span className="badge badge-blue">{item.products?.common_unit || '—'}</span></td>
                                                    <td style={{ fontWeight: 600 }}>{item.products?.name || '—'}</td>
                                                    <td className="text-right">R$ {Number(item.unit_price).toFixed(2)}</td>
                                                    <td className="text-right" style={{ fontWeight: 800 }}>
                                                        R$ {Number(item.total).toFixed(2)}
                                                        {item.division_factor && item.unit_price_divided && (
                                                            <div style={{ fontSize: 11, color: 'var(--orange)', fontWeight: 600 }}>
                                                                d/{item.division_factor} = R$ {Number(item.unit_price_divided).toFixed(2)}/un
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Actions */}
                                <div className="history-actions" style={{ display: 'flex', gap: 8, padding: '12px 16px', borderTop: '1px solid var(--gray-100)' }}>
                                    <button className="btn btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); generateWhatsAppText(t) }}>
                                        <MessageCircle size={16} /> WhatsApp
                                    </button>
                                    <button className="btn btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); window.print() }}>
                                        <Printer size={16} /> Imprimir
                                    </button>
                                    <button className="btn btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(t.id) }} style={{ color: 'var(--red)', marginLeft: 'auto' }}>
                                        <Trash2 size={16} /> Excluir
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {toast && <div className="toast">{toast}</div>}
        </div>
    )
}
