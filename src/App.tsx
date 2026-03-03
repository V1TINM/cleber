import { useState } from 'react'
import { ClipboardList, Package, History } from 'lucide-react'
import OrderPage from './components/order-page'
import ProductsPage from './components/products-page'
import HistoryPage from './components/history-page'

type Tab = 'order' | 'products' | 'history'

function App() {
  const [tab, setTab] = useState<Tab>('order')

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header className="no-print app-header" style={{
        background: 'white',
        borderBottom: '1px solid var(--gray-200)',
        padding: '16px 24px',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          {/* Logo */}
          <div className="logo-area" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10,
                background: 'var(--green)', color: 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 900, fontSize: 18
              }}>C</div>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 900, lineHeight: 1 }}>CLEBER</h1>
                <p style={{ fontSize: 11, color: 'var(--gray-400)', fontWeight: 600 }}>Sistema CEASA</p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="tab-bar">
            <button className={`tab-btn ${tab === 'order' ? 'active' : ''}`} onClick={() => setTab('order')}>
              <ClipboardList size={20} /> <span className="tab-label">Novo Pedido</span>
            </button>
            <button className={`tab-btn ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
              <Package size={20} /> <span className="tab-label">Produtos</span>
            </button>
            <button className={`tab-btn ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
              <History size={20} /> <span className="tab-label">Histórico</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="app-main" style={{ flex: 1, padding: '24px', maxWidth: 1100, margin: '0 auto', width: '100%' }}>
        {tab === 'order' && <OrderPage />}
        {tab === 'products' && <ProductsPage />}
        {tab === 'history' && <HistoryPage />}
      </main>
    </div>
  )
}

export default App
