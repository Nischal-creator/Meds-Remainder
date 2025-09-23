import React, { useEffect, useState, useRef } from "react";
import { PieChart } from "react-minimal-pie-chart";
import "./home.css";
import medalertAudio from "../audio/medalert.mp3";

export default function Home({ user, showToast }) {
    const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5050';
    const [showWelcome, setShowWelcome] = useState(true);
    const [date, setDate] = useState(new Date());
    const [typedDesc, setTypedDesc] = useState("");
    const [showReminder, setShowReminder] = useState(true);
    const [showSuccess, setShowSuccess] = useState(false);
    const [meds, setMeds] = useState([]);
    const descText = "Your personal medical care, keep the track of your medicines.";

    // Audio ref for medicine alert
    const audioRef = useRef(null);

    useEffect(() => {
        const lastVisitDate = localStorage.getItem('lastVisitDate');
        const currentDate = new Date().toLocaleDateString();

        if (lastVisitDate !== currentDate) {
            localStorage.removeItem('medStatus');
            localStorage.removeItem('recentlyTaken');
            localStorage.removeItem('activeReminders');
            localStorage.removeItem('activeReminderMap');
            localStorage.setItem('lastVisitDate', currentDate);
            // Force reload to reflect the changes
            window.location.reload();
        }
    }, []);

    useEffect(() => {
        if (!showWelcome) return;
        setTypedDesc("");
        let i = 0;
        const type = () => {
            if (i <= descText.length) {
                setTypedDesc(descText.slice(0, i));
                i++;
                setTimeout(type, 60);
            }
        };
        type();
    }, [showWelcome]);

    useEffect(() => {
        if (!showWelcome) return;
        const handleClick = () => setShowWelcome(false);
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, [showWelcome]);

    useEffect(() => {
        const interval = setInterval(() => setDate(new Date()), 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        let timer;
        if (showSuccess) {
            timer = setTimeout(() => setShowSuccess(false), 10000);
        }
        return () => clearTimeout(timer);
    }, [showSuccess]);

    useEffect(() => {
        // Fetch medicines from backend for this user
        const fetchMeds = async () => {
            if (!user?.name) return;
            try {
                const res = await fetch(`${API_BASE}/api/get-medicines?full_name=${encodeURIComponent(user.name)}`);
                const data = await res.json();
                if (data && data.medicine_name) {
                    const names = data.medicine_name.split(',');
                    const dosages = (data.dosages || '').split(',');
                    const times = (data.time_take || '').split(',');
                    const medsArr = names.map((name, i) => ({
                        name: name || '',
                        dosage: dosages[i] || '',
                        time: times[i] || '',
                        status: 'Upcoming' // Default status, you can enhance this logic
                    })).filter(med => med.name);
                    setMeds(medsArr);
                } else {
                    setMeds([]);
                }
            } catch (err) {
                setMeds([]);
            }
        };
        fetchMeds();
    }, [user]);

    // Track status for each medicine (in-memory for session, persisted in localStorage)
    const [medStatus, setMedStatus] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('medStatus') || '{}');
        } catch {
            return {};
        }
    });
    // Track recently taken medicines (persisted in localStorage)
    const [recentlyTaken, setRecentlyTaken] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('recentlyTaken') || '[]');
        } catch {
            return [];
        }
    });

    // Persist pending reminders that should stay visible until Taken
    const [activeReminders, setActiveReminders] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('activeReminders') || '[]');
        } catch {
            return [];
        }
    });
    const [activeReminderMap, setActiveReminderMap] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('activeReminderMap') || '{}');
        } catch {
            return {};
        }
    });

    // Compute taken and upcoming counts using medStatus
    const takenCount = meds.filter(med => (medStatus[med.name + '_' + med.time] || med.status) === 'Taken').length;
    const scheduledCount = meds.length;
    const upcomingCount = meds.filter(med => (medStatus[med.name + '_' + med.time] || med.status) === 'Upcoming').length;

    // Notification state for 'Taken' success
    const [successTimeout, setSuccessTimeout] = useState(null);

    // Persist medStatus and recentlyTaken to localStorage on change
    useEffect(() => {
        localStorage.setItem('medStatus', JSON.stringify(medStatus));
    }, [medStatus]);
    useEffect(() => {
        localStorage.setItem('recentlyTaken', JSON.stringify(recentlyTaken));
    }, [recentlyTaken]);
    useEffect(() => {
        localStorage.setItem('activeReminders', JSON.stringify(activeReminders));
    }, [activeReminders]);
    useEffect(() => {
        localStorage.setItem('activeReminderMap', JSON.stringify(activeReminderMap));
    }, [activeReminderMap]);

    // Helper to get current time in HH:mm
    const getCurrentTime = () => {
        const now = new Date();
        return now.toTimeString().slice(0, 5);
    };

    // Add meds to activeReminders when they become due; keep until user clicks Taken
    useEffect(() => {
        const nowTime = getCurrentTime();
        const notTakenMeds = meds.filter(med => (medStatus[med.name + '_' + med.time] || med.status) !== 'Taken');
        const newlyDue = notTakenMeds.filter(med => med.time && med.time.slice(0, 5) === nowTime);
        if (newlyDue.length === 0) return;
        setActiveReminders(prev => {
            const next = [...prev];
            const newMap = { ...activeReminderMap };
            for (const med of newlyDue) {
                const key = med.name + '_' + med.time;
                if (!next.includes(key)) {
                    next.push(key);
                    newMap[key] = med;
                }
            }
            setActiveReminderMap(newMap);
            return next;
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [date.toTimeString().slice(0, 5), JSON.stringify(meds), JSON.stringify(medStatus)]);

    // Track which due medicines have been marked as taken in the current window (for badge calc if needed)
    const [takenThisWindow, setTakenThisWindow] = useState([]);

    // Handle 'Taken' click for a specific due medicine
    const handleTaken = (med) => {
        setShowReminder(false);
        setRecentlyTaken(prev => [...prev, { name: med.name, time: med.time }]);
        setMedStatus(prev => ({ ...prev, [med.name + '_' + med.time]: 'Taken' }));
        if (window.addMedicineHistory) window.addMedicineHistory(med.name, 'taken');
        setTakenThisWindow(prev => [...prev, med.name + '_' + med.time]);
        // Remove from persistent active reminders
        const key = med.name + '_' + med.time;
        setActiveReminders(prev => prev.filter(k => k !== key));
        setActiveReminderMap(prev => {
            const copy = { ...prev };
            delete copy[key];
            return copy;
        });
        if (showToast) showToast('Medicine Taken', 'warning');
    };

    useEffect(() => {
        // Clean up timeout on unmount
        return () => {
            if (successTimeout) clearTimeout(successTimeout);
        };
    }, [successTimeout]);

    const formatDate = (date) => {
        return date.toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const formatTime = (date) => {
        return date.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    // Only show reminders for medicines that are not marked as 'Taken'
    const remindersMeds = meds.filter(med => {
        const status = medStatus[med.name + '_' + med.time] || med.status;
        return status !== 'Taken';
    });

    // Re-alert every 3 minutes for active reminders: replay audio
    useEffect(() => {
        const interval = setInterval(() => {
            if (activeReminders.length > 0 && audioRef.current) {
                audioRef.current.currentTime = 0;
                audioRef.current.play().catch(() => { });
            }
        }, 180000);
        return () => clearInterval(interval);
    }, [activeReminders.length]);

    // Play audio exactly when new notifications are added
    const prevActiveRef = useRef([]);
    useEffect(() => {
        const prev = prevActiveRef.current || [];
        const added = activeReminders.filter(k => !prev.includes(k));
        if (added.length > 0 && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(error => {
                console.log('Audio play failed:', error);
            });
        }
        prevActiveRef.current = activeReminders;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [JSON.stringify(activeReminders)]);

    return (
        <div className="home-root" style={{ position: 'relative' }}>
            {showWelcome && <div className="home-blur-overlay"></div>}
            {showWelcome && (
                <div className="home-welcome-slide show">
                    Welcome to Medic
                    <div className="home-welcome-desc">{typedDesc}</div>
                </div>
            )}
            {/* Move header to the top */}
            <div className="home-header">
                <div className="home-header-title">Today's Overview</div>
                <div className="home-header-date">
                    {formatDate(date)}
                    <span className="home-header-time">{formatTime(date)}</span>
                </div>
            </div>
            {/* Only show piecharts if there are medicines */}
            {scheduledCount > 0 && (
                <div className="home-piecharts-row" style={{ display: 'flex', gap: 40, marginBottom: 32 }}>
                    <div className="home-piechart-box">
                        <PieChart
                            data={[
                                { title: 'Taken', value: takenCount, color: '#2193b0' },
                                { title: 'Not Taken', value: scheduledCount - takenCount, color: '#e0e7ef' },
                            ]}
                            totalValue={scheduledCount}
                            lineWidth={30}
                            rounded
                            animate
                            label={() =>
                                scheduledCount > 0 ? `${Math.round((takenCount / scheduledCount) * 100)}%` : ''
                            }
                            labelPosition={0}
                            labelStyle={{
                                fontSize: '1.5em',
                                fill: '#2193b0',
                                fontWeight: 700,
                                dominantBaseline: 'central',
                            }}
                            style={{ height: 120 }}
                        />
                        <div className="home-piechart-label-main">Medicines Taken</div>
                    </div>
                    <div className="home-piechart-box">
                        <PieChart
                            data={[
                                { title: 'Scheduled', value: upcomingCount, color: '#2193b0' },
                                { title: 'Other', value: scheduledCount - upcomingCount, color: '#e0e7ef' },
                            ]}
                            totalValue={scheduledCount}
                            lineWidth={30}
                            rounded
                            animate
                            label={() =>
                                scheduledCount > 0 ? `${Math.round((upcomingCount / scheduledCount) * 100)}%` : ''
                            }
                            labelPosition={0}
                            labelStyle={{
                                fontSize: '1.5em',
                                fill: '#2193b0',
                                fontWeight: 700,
                                dominantBaseline: 'central',
                            }}
                            style={{ height: 120 }}
                        />
                        <div className="home-piechart-label-main">Scheduled Medicines</div>
                    </div>
                </div>
            )}
            {/* Floating notification container - stacks notifications vertically */}
            <div className={`home-floating-notification`}>
                {/* Notification counter badge */}
                {activeReminders.length > 0 && (
                    <div style={{
                        position: 'absolute',
                        top: '-8px',
                        right: '-8px',
                        background: '#ff4757',
                        color: 'white',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        zIndex: 101
                    }}>
                        {activeReminders.length}
                    </div>
                )}
                {/* 1. Show stacked due notifications if any */}
                {activeReminders.length > 0 && activeReminders.map((key, idx) => {
                    const med = activeReminderMap[key];
                    if (!med) return null;
                    return (
                        <div
                            key={key}
                            className="home-notification-item"
                            style={{
                                zIndex: 100 - idx, // Stack with decreasing z-index
                                transform: `translateX(${idx * 2}px)`, // Slight horizontal offset for visual stacking
                                animationDelay: `${idx * 0.1}s` // Staggered animation
                            }}
                        >
                            <div className="home-notification-text">
                                Time to take medicine: <b>{med.name} ({med.dosage})</b>
                            </div>
                            <button className="home-notif-btn" onClick={() => handleTaken(med)}>Taken</button>
                        </div>
                    );
                })}
                {/* 3. Fallback: always show this if no due notifications and not in success state */}
                {activeReminders.length === 0 && (
                    <div className="home-notification-item">
                        <span className="home-floating-empty">No notifications for now</span>
                    </div>
                )}
            </div>
            <div className="home-meds-table-box">
                <div className="home-meds-title">
                    Today's Medications
                    {scheduledCount > 0 && <span style={{ color: '#666', fontWeight: 'normal' }}> ({scheduledCount} total)</span>}
                </div>
                {scheduledCount > 0 ? (
                    <table className="home-meds-table">
                        <thead>
                            <tr>
                                <th>Medication</th>
                                <th>Dosage</th>
                                <th>Time</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {meds.map((med, i) => (
                                <tr key={i}>
                                    <td>{med.name}</td>
                                    <td>{med.dosage}</td>
                                    <td>{med.time}</td>
                                    <td>
                                        <span className={`home-status-badge ${((medStatus[med.name + '_' + med.time] || med.status).toLowerCase())}`}>
                                            {medStatus[med.name + '_' + med.time] || med.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="home-empty-state">
                        <div className="home-empty-state-icon">💊</div>
                        <div>No medications scheduled for today</div>
                    </div>
                )}
            </div>
            <div className="home-reminders-box">
                <div className="home-reminders-title">Active Reminders</div>
                {remindersMeds.length > 0 ? (
                    remindersMeds
                        .filter(med => med.status === "Upcoming")
                        .slice(0, 3)
                        .map((med, i) => (
                            <div key={i} className="home-reminder-item" style={{ marginBottom: i < 2 ? '12px' : '0' }}>
                                <div className="home-reminder-icon">
                                    <svg width="28" height="28" fill="none" viewBox="0 0 24 24">
                                        <rect x="3" y="11" width="18" height="10" rx="2" stroke="#2193b0" strokeWidth="2" />
                                        <path d="M8 11V7a4 4 0 1 1 8 0v4" stroke="#2193b0" strokeWidth="2" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="home-reminder-med">{med.name}</div>
                                    <div className="home-reminder-next">Next dose at {med.time}</div>
                                </div>
                            </div>
                        ))
                ) : (
                    <div className="home-empty-state">
                        <div className="home-empty-state-icon">✅</div>
                        <div>All medications taken for today!</div>
                    </div>
                )}
            </div>
            {/* Audio element for medicine alerts */}
            <audio ref={audioRef} preload="auto">
                <source src={medalertAudio} type="audio/mpeg" />
            </audio>
        </div>
    );
}
