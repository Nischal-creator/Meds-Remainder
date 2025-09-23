import React, { useEffect, useState } from 'react';
import './history.css';

// Utility to get and set history in localStorage
const getHistory = () => {
    try {
        return JSON.parse(localStorage.getItem('medicHistory') || '[]');
    } catch {
        return [];
    }
};
const setHistory = (history) => {
    localStorage.setItem('medicHistory', JSON.stringify(history));
};

export default function History({ showToast }) {
    const [historyData, setHistoryData] = useState(getHistory());

    // Listen for history updates from other tabs/components
    useEffect(() => {
        const onStorage = () => setHistoryData(getHistory());
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    // Helper to add a new history entry
    window.addMedicineHistory = (medicine, action = 'add') => {
        const now = new Date();
        let status = '';
        if (action === 'add') status = 'New medicine added';
        if (action === 'taken') status = 'Dosage taken';
        if (action === 'edit') status = 'Changes made on medicines';
        if (action === 'delete') status = 'Medicine deleted';
        const entry = {
            date: now.toLocaleDateString(),
            time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            medicine,
            status,
        };
        const updated = [entry, ...getHistory()].slice(0, 50); // keep last 50
        setHistory(updated);
        setHistoryData(updated);
    };

    const handleClearHistory = () => {
        if (!historyData.length) return;
        setHistory([]);
        setHistoryData([]);
        if (showToast) showToast('History cleared', 'success');
    };

    return (
        <div className="history-root">
            <div className="history-header-row">
                <h2 className="history-title">History</h2>
                <button
                    className="history-clear-btn"
                    onClick={handleClearHistory}
                    disabled={historyData.length === 0}
                    title={historyData.length === 0 ? 'No history to clear' : 'Clear all history'}
                >
                    Clear History
                </button>
            </div>
            <div className="history-table">
                {historyData.length === 0 ? (
                    <div className="history-table-row" style={{ color: '#aaa', fontStyle: 'italic' }}>No history yet.</div>
                ) : (
                    historyData.map((entry, idx) => (
                        <div className="history-table-row" key={idx}>
                            <div className="history-col date">{entry.date}</div>
                            <div className="history-col medicine">{entry.medicine}</div>
                            <div className="history-col status">{entry.status}</div>
                            <div className="history-col time">{entry.time}</div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
