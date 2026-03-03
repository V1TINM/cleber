import React from 'react';
import { LayoutDashboard, ShoppingCart, Users, Package, History, Settings } from 'lucide-react';

const Sidebar = () => {
    const menuItems = [
        { icon: <LayoutDashboard className="w-5 h-5" />, label: 'Painel', active: true },
        { icon: <ShoppingCart className="w-5 h-5" />, label: 'Nova Venda' },
        { icon: <Package className="w-5 h-5" />, label: 'Produtos' },
        { icon: <Users className="w-5 h-5" />, label: 'Clientes/Fornecedores' },
        { icon: <History className="w-5 h-5" />, label: 'Histórico' },
        { icon: <Settings className="w-5 h-5" />, label: 'Configurações' },
    ];

    return (
        <div className="w-64 h-screen bg-card border-r flex flex-col">
            <div className="p-6">
                <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
                    <Package className="w-8 h-8" />
                    CLEBER
                </h1>
                <p className="text-xs text-muted-foreground mt-1 text-slate-400">Sistema CEASA</p>
            </div>

            <nav className="flex-1 px-4 space-y-1">
                {menuItems.map((item, idx) => (
                    <button
                        key={idx}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${item.active
                            ? 'bg-primary text-primary-foreground font-medium'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                    >
                        {item.icon}
                        {item.label}
                    </button>
                ))}
            </nav>

            <div className="p-4 border-t mt-auto">
                <div className="flex items-center gap-3 px-2">
                    <div className="w-8 h-8 rounded-full bg-slate-200 border flex items-center justify-center text-xs font-bold">
                        AD
                    </div>
                    <div>
                        <p className="text-sm font-medium">Administrador</p>
                        <p className="text-xs text-muted-foreground">Online</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Layout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="flex h-screen bg-background overflow-hidden">
            <Sidebar />
            <main className="flex-1 overflow-auto p-8">
                {children}
            </main>
        </div>
    );
};

export default Layout;
