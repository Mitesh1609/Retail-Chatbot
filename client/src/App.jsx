import { useState } from 'react';
import Chat from './components/Chat.jsx';
import Catalog from './components/Catalog.jsx';

export default function App() {
    const [screen, setScreen] = useState('chat'); // 'chat' | 'catalog'
    const [customer, setCustomer] = useState(null); // { name, phone }

    return (
        <div style={styles.container}>
            {/* Header */}
            <div style={styles.header}>
                <span style={styles.shopName}>🏪 Shop Assistant</span>
                <div style={styles.tabs}>
                    <button
                        style={{ ...styles.tab, ...(screen === 'chat' ? styles.activeTab : {}) }}
                        onClick={() => setScreen('chat')}
                    >
                        💬 Chat
                    </button>
                    <button
                        style={{ ...styles.tab, ...(screen === 'catalog' ? styles.activeTab : {}) }}
                        onClick={() => setScreen('catalog')}
                    >
                        📦 Products
                    </button>
                </div>
            </div>

            {/* Screen */}
            {screen === 'chat'
                ? <Chat customer={customer} setCustomer={setCustomer} />
                : <Catalog />
            }
        </div>
    );
}

const styles = {
    container: {
        maxWidth: 480,
        margin: '0 auto',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#fff',
        boxShadow: '0 0 20px rgba(0,0,0,0.1)',
    },
    header: {
        backgroundColor: '#2563EB',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    shopName: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 16,
    },
    tabs: {
        display: 'flex',
        gap: 8,
    },
    tab: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        color: '#fff',
        border: 'none',
        borderRadius: 8,
        padding: '6px 12px',
        fontSize: 13,
        cursor: 'pointer',
        fontWeight: '600',
    },
    activeTab: {
        backgroundColor: '#fff',
        color: '#2563EB',
    },
};