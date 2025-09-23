import React, { useState, useEffect, useRef } from 'react';
import './medicines.css';

export default function Medicines({ user, showToast }) {
    const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5050';
    // Load medicines from localStorage first
    const [medicines, setMedicines] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('medicinesList') || '[]');
        } catch {
            return [];
        }
    });

    // Persist medicines to localStorage on change
    useEffect(() => {
        localStorage.setItem('medicinesList', JSON.stringify(medicines));
    }, [medicines]);

    // Fetch from backend if user is present
    useEffect(() => {
        // Fetch medicines from backend for this user
        const fetchMeds = async () => {
            if (!user?.name) return;
            try {
                const res = await fetch(`${API_BASE}/api/get-medicines?full_name=${encodeURIComponent(user.name)}`);
                const data = await res.json();
                if (data && data.medicine_name) {
                    // Split comma-separated values
                    const names = data.medicine_name.split(',');
                    const dosages = (data.dosages || '').split(',');
                    const times = (data.time_take || '').split(',');
                    const meds = names.map((name, i) => ({
                        name: name || '',
                        dosage: dosages[i] || '',
                        reminder: times[i] || '',
                        rxCui: data.rxcui && data.rxcui[i] ? data.rxcui[i] : null
                    })).filter(med => med.name);
                    setMedicines(meds);
                } else {
                    setMedicines([]);
                }
            } catch (err) {
                setMedicines([]);
            }
        };
        fetchMeds();
    }, [user]);

    const [form, setForm] = useState({ name: '', dosage: '', reminder: '' });
    const [editIdx, setEditIdx] = useState(null);
    const [editForm, setEditForm] = useState({ name: '', dosage: '', reminder: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [suggestions, setSuggestions] = useState([]);
    const [suggestLoading, setSuggestLoading] = useState(false);
    const suggestDebounceRef = useRef(null);
    const suggestCacheRef = useRef(new Map());
    const [selectedRxCui, setSelectedRxCui] = useState(null);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [detailsData, setDetailsData] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [sideEffects, setSideEffects] = useState(null);
    const [usage, setUsage] = useState(null);
    const [fdaLoading, setFdaLoading] = useState(false);
    const [warnings, setWarnings] = useState(null);
    const [fdaUrl, setFdaUrl] = useState(null);
    // Store RxCUI with each medicine (in-memory, not persisted to backend yet)
    // We'll use selectedRxCui when adding, and attach it to the medicine object

    // Fetch RxNorm suggestions as user types with caching and single API call
    const fetchSuggestions = async (term) => {
        const trimmed = term.trim();
        if (!trimmed) {
            setSuggestions([]);
            return;
        }
        // Cache hit
        if (suggestCacheRef.current.has(trimmed.toLowerCase())) {
            setSuggestions(suggestCacheRef.current.get(trimmed.toLowerCase()));
            return;
        }
        setSuggestLoading(true);
        try {
            const res = await fetch(`https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encodeURIComponent(trimmed)}`);
            const data = await res.json();
            const candidates = data.approximateGroup?.candidate || [];
            // Use names directly from candidates and dedupe by name
            const seen = new Set();
            const names = candidates
                .filter(c => c.rxcui && (c.name || c.rxstring))
                .slice(0, 12)
                .map(c => ({ name: c.name || c.rxstring, rxCui: c.rxcui }))
                .filter(item => {
                    const key = (item.name || '').toLowerCase();
                    if (seen.has(key)) return false;
                    seen.add(key);
                    return true;
                })
                .slice(0, 8);
            setSuggestions(names);
            suggestCacheRef.current.set(trimmed.toLowerCase(), names);
        } catch {
            setSuggestions([]);
        }
        setSuggestLoading(false);
    };

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        if (e.target.name === 'name') {
            setSelectedRxCui(null);
            if (suggestDebounceRef.current) clearTimeout(suggestDebounceRef.current);
            const nextTerm = e.target.value;
            suggestDebounceRef.current = setTimeout(() => {
                fetchSuggestions(nextTerm);
            }, 300);
        }
    };

    const handleSuggestionClick = (suggestion) => {
        setForm({ ...form, name: suggestion.name });
        setSelectedRxCui(suggestion.rxCui);
        setSuggestions([]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name || !form.dosage || !form.reminder) return;
        // Attach RxCUI to medicine if available
        const medToAdd = { ...form, rxCui: selectedRxCui };
        setMedicines([...medicines, medToAdd]);
        setForm({ name: '', dosage: '', reminder: '' });
        setSelectedRxCui(null);
        setSuggestions([]);
        // Add to history
        if (window.addMedicineHistory) window.addMedicineHistory(medToAdd.name, 'add');
        // Save to backend if user is present
        if (user?.name) {
            setLoading(true);
            setError(null);
            try {
                await fetch(`${API_BASE}/api/add-medicine`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        full_name: user.name,
                        medicine_name: form.name,
                        dosages: form.dosage,
                        time_take: form.reminder
                    })
                });
                if (showToast) showToast('Medicine added successfully!', 'success');
            } catch (err) {
                setError('Failed to save medicine to backend.');
                if (showToast) showToast('Failed to save medicine.', 'error');
            }
            setLoading(false);
        }
    };

    // Fetch and show details modal
    const handleShowDetails = async (med) => {
        setDetailsOpen(true);
        setDetailsLoading(true);
        setFdaLoading(true);
        setSideEffects(null);
        setUsage(null);
        setWarnings(null);
        setFdaUrl(null);
        let rxCuiToUse = med.rxCui;
        try {
            // Resolve RxCUI by name if not present
            if (!rxCuiToUse && med.name) {
                const approxRes = await fetch(`https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encodeURIComponent(med.name)}`);
                const approxData = await approxRes.json();
                const cand = approxData?.approximateGroup?.candidate?.[0];
                rxCuiToUse = cand?.rxcui || null;
            }
            if (rxCuiToUse) {
                const res = await fetch(`https://rxnav.nlm.nih.gov/REST/rxcui/${rxCuiToUse}/properties.json`);
                const data = await res.json();
                setDetailsData(data.properties);
            } else {
                setDetailsData(null);
            }
        } catch {
            setDetailsData(null);
        }
        setDetailsLoading(false);
        // Fetch usage, side effects, warnings, and FDA URL from OpenFDA
        try {
            const fdaRes = await fetch(`https://api.fda.gov/drug/label.json?search=openfda.brand_name:${encodeURIComponent(med.name)}&limit=1`);
            const fdaData = await fdaRes.json();
            const result = fdaData.results && fdaData.results[0];
            setUsage(result?.indications_and_usage ? result.indications_and_usage[0] : null);
            setSideEffects(result?.adverse_reactions ? result.adverse_reactions[0] : null);
            setWarnings(result?.boxed_warning ? result.boxed_warning[0] : (result?.warnings ? result.warnings[0] : null));
            setFdaUrl(result?.set_id ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${result.set_id}` : null);
        } catch {
            setUsage(null);
            setSideEffects(null);
            setWarnings(null);
            setFdaUrl(null);
        }
        setFdaLoading(false);
    };
    const handleCloseDetails = () => {
        setDetailsOpen(false);
        setDetailsData(null);
        setSideEffects(null);
        setUsage(null);
        setWarnings(null);
        setFdaUrl(null);
    };

    const summarizeText = (text, maxSentences = 3) => {
        if (!text) return null;
        try {
            // Remove extra whitespace and line breaks
            const cleaned = String(text).replace(/\s+/g, ' ').trim();
            // Split by common sentence terminators
            const parts = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
            return parts.slice(0, maxSentences).join(' ');
        } catch {
            return text;
        }
    };

    const handleDelete = async (idx) => {
        if (window.addMedicineHistory) window.addMedicineHistory(medicines[idx].name, 'delete');
        setMedicines(medicines.filter((_, i) => i !== idx));
        if (user?.name) {
            try {
                await fetch(`${API_BASE}/api/delete-medicine`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        full_name: user.name,
                        index: idx
                    })
                });
                if (showToast) showToast('Medicine deleted.', 'error');
            } catch {
                if (showToast) showToast('Failed to delete medicine.', 'error');
            }
        }
    };

    const handleEdit = (idx) => {
        setEditIdx(idx);
        setEditForm(medicines[idx]);
    };

    const handleEditChange = (e) => {
        setEditForm({ ...editForm, [e.target.name]: e.target.value });
    };

    const handleEditSave = async (idx) => {
        const updated = medicines.map((med, i) => i === idx ? editForm : med);
        setMedicines(updated);
        setEditIdx(null);
        if (window.addMedicineHistory) window.addMedicineHistory(editForm.name, 'edit');
        if (user?.name) {
            try {
                await fetch(`${API_BASE}/api/edit-medicine`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        full_name: user.name,
                        index: idx,
                        medicine_name: editForm.name,
                        dosages: editForm.dosage,
                        time_take: editForm.reminder
                    })
                });
                if (showToast) showToast('Medicine updated.', 'warning');
            } catch {
                if (showToast) showToast('Failed to update medicine.', 'error');
            }
        }
    };

    const handleEditCancel = () => {
        setEditIdx(null);
    };

    // Use user-added medicines if any, otherwise show default list
    const displayMeds = medicines;
    const isEditingDefault = false;

    return (
        <div className="medicines-root">
            {/* Add Medicine Form Section */}
            <div className="medicines-form-section">
                <h2 className="medicines-form-title">Add Medicine & Set Reminder</h2>
                <form className="medicines-form" onSubmit={handleSubmit} autoComplete="off">
                    <div style={{ position: 'relative' }}>
                        <input
                            type="text"
                            name="name"
                            placeholder="Medicine Name"
                            value={form.name}
                            onChange={handleChange}
                            className="medicines-input"
                            autoComplete="off"
                        />
                        {suggestLoading && <div className="medicines-suggest-loading">Loading...</div>}
                        {suggestions.length > 0 && (
                            <div className="medicines-suggest-list">
                                {suggestions.map((s, i) => (
                                    <div
                                        key={`${s.rxCui}-${i}`}
                                        className="medicines-suggest-item"
                                        onClick={() => handleSuggestionClick(s)}
                                    >
                                        {s.name}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <input
                        type="text"
                        name="dosage"
                        placeholder="Dosage (e.g., 500mg)"
                        value={form.dosage}
                        onChange={handleChange}
                        className="medicines-input"
                    />
                    <input
                        type="time"
                        name="reminder"
                        placeholder="Reminder Time"
                        value={form.reminder}
                        onChange={handleChange}
                        className="medicines-input"
                    />
                    <button type="submit" className="medicines-btn">Add Medicine</button>
                </form>
            </div>

            {/* Medicine List Table Section */}
            <div className="medicines-table-section">
                <h3 className="medicines-table-title">Medicine List</h3>
                <table className="medicines-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Dosage</th>
                            <th>Time</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {displayMeds.map((med, idx) => (
                            editIdx === idx && !isEditingDefault ? (
                                <tr key={idx}>
                                    <td><input type="text" name="name" value={editForm.name} onChange={handleEditChange} className="medicines-input" /></td>
                                    <td><input type="text" name="dosage" value={editForm.dosage} onChange={handleEditChange} className="medicines-input" /></td>
                                    <td><input type="time" name="reminder" value={editForm.reminder} onChange={handleEditChange} className="medicines-input" /></td>
                                    <td>
                                        <button className="medicines-action-btn" onClick={() => handleEditSave(idx)}>Save</button>
                                        <button className="medicines-action-btn" style={{ marginLeft: '8px' }} onClick={handleEditCancel}>Cancel</button>
                                    </td>
                                </tr>
                            ) : (
                                <tr key={idx}>
                                    <td>
                                        <div
                                            className={`medicines-name-cell clickable`}
                                            title={med.name}
                                            onClick={() => handleShowDetails(med)}
                                            role={'button'}
                                            tabIndex={0}
                                            aria-label={`View details for ${med.name}`}
                                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleShowDetails(med); } }}
                                        >
                                            <span className="medicines-name-text">{med.name}</span>
                                        </div>
                                    </td>
                                    <td>{med.dosage}</td>
                                    <td>{med.reminder}</td>
                                    <td>
                                        {!isEditingDefault && <>
                                            <button className="medicines-action-btn" onClick={() => handleEdit(idx)}>Edit</button>
                                            <button className="medicines-action-btn" style={{ marginLeft: '8px' }} onClick={() => handleDelete(idx)}>Delete</button>
                                        </>}
                                    </td>
                                </tr>
                            )
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Details Modal */}
            {detailsOpen && (
                <div className="medicines-modal-overlay">
                    <div className="medicines-modal-box">
                        <button className="medicines-modal-close" onClick={handleCloseDetails}>&times;</button>
                        <div className="medicines-modal-title">Medicine Details</div>
                        {detailsLoading ? (
                            <div style={{ textAlign: 'center', margin: '32px 0' }}>
                                <span className="spinner" style={{ fontSize: 32, color: '#2193b0' }}>⏳</span>
                                <div>Loading details...</div>
                            </div>
                        ) : detailsData ? (
                            <div className="medicines-modal-content">
                                <div style={{ marginBottom: 12 }}><b>💊 Name:</b> {detailsData.name}</div>
                                <div style={{ marginBottom: 12 }}><b>🆔 RxCUI:</b> {detailsData.rxcui}</div>
                                {fdaLoading ? (
                                    <div style={{ marginTop: 18, textAlign: 'center' }}>Loading usage and side effects...</div>
                                ) : (
                                    <>
                                        {usage && (
                                            <div style={{ marginTop: 16 }}>
                                                <b>💊 Use of medicine:</b>
                                                <div style={{ color: '#176b87', fontSize: 15, marginTop: 4 }}>
                                                    {summarizeText(usage, 3)}
                                                </div>
                                            </div>
                                        )}
                                        {sideEffects && (
                                            <div style={{ marginTop: 16 }}>
                                                <b>⚠️ Side effects:</b>
                                                <div style={{ color: '#b26b00', fontSize: 15, marginTop: 4 }}>
                                                    {summarizeText(sideEffects, 3)}
                                                </div>
                                            </div>
                                        )}
                                        {(!usage && !sideEffects) && (
                                            <div style={{ marginTop: 16, color: '#999' }}>No summary available.</div>
                                        )}
                                        {warnings && <div style={{ marginTop: 22, background: '#fff3cd', border: '1.5px solid #ffeaa7', borderRadius: 8, padding: '12px 14px', color: '#b26b00', fontWeight: 600, fontSize: 15 }}><b>🚨 Warning:</b><br />{warnings}</div>}
                                        {fdaUrl && <div style={{ marginTop: 18, textAlign: 'center' }}><a href={fdaUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#2193b0', textDecoration: 'underline', fontWeight: 500 }}>View Full FDA Label</a></div>}
                                    </>
                                )}
                                {/* Additional metadata (kept but moved below) */}
                                {detailsData.synonym && <div style={{ marginTop: 18 }}><b>📝 Synonym:</b> {detailsData.synonym}</div>}
                                {detailsData.brandName && <div style={{ marginTop: 8 }}><b>🏷️ Brand Name:</b> {detailsData.brandName}</div>}
                                {detailsData.fullName && <div style={{ marginTop: 8 }}><b>📋 Full Name:</b> {detailsData.fullName}</div>}
                                {detailsData.strength && <div style={{ marginTop: 8 }}><b>💪 Strength:</b> {detailsData.strength}</div>}
                                {detailsData.dosageFormName && <div style={{ marginTop: 8 }}><b>💉 Dosage Form:</b> {detailsData.dosageFormName}</div>}
                                {detailsData.routeName && <div style={{ marginTop: 8 }}><b>🚚 Route:</b> {detailsData.routeName}</div>}
                                {detailsData.suppress && <div style={{ marginTop: 8 }}><b>🔒 Suppress:</b> {detailsData.suppress}</div>}
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', color: '#b26b00', fontWeight: 500 }}>No details found for this medicine.</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
