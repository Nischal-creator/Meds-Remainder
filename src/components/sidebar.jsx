import React, { useState } from "react";
import "./sidebar.css";

const tabs = [
    {
        key: "home",
        label: "Home",
        icon: (
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24"><path d="M3 10.5L12 4l9 6.5V20a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4h-4v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10.5z" stroke="#2193b0" strokeWidth="2" strokeLinejoin="round" /></svg>
        ),
    },
    {
        key: "medications",
        label: "Medications",
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" fill="#2193b0" viewBox="0 0 256 256">
                <path
                    d="M216.42,39.6a53.26,53.26,0,0,0-75.32,0L39.6,141.09a53.26,53.26,0,0,0,75.32,75.31h0L216.43,114.91A53.31,53.31,0,0,0,216.42,39.6ZM103.61,205.09h0a37.26,37.26,0,0,1-52.7-52.69L96,107.31,148.7,160ZM205.11,103.6,160,148.69,107.32,96l45.1-45.09a37.26,37.26,0,0,1,52.69,52.69ZM189.68,82.34a8,8,0,0,1,0,11.32l-24,24a8,8,0,1,1-11.31-11.32l24-24A8,8,0,0,1,189.68,82.34Z"
                ></path>
            </svg>
        ),
    },
    {
        key: "history",
        label: "History",
        icon: (
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="#2193b0" strokeWidth="2" /><path d="M12 7v5l3 3" stroke="#2193b0" strokeWidth="2" strokeLinecap="round" /></svg>
        ),
    },
];

const Sidebar = ({ activeTab, onTabChange, onLogout, user }) => {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <div className={`sidebar${collapsed ? " collapsed" : ""}`}>
            <div className="sidebar-top">
                <div className="sidebar-logo-row">
                    <div className="sidebar-logo">
                        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <linearGradient id="medic-pill-gradient" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#1277dd" />
                                    <stop offset="1" stopColor="#0097a7" />
                                </linearGradient>
                            </defs>
                            <rect x="13" y="6" width="6" height="20" rx="3" transform="rotate(45 16 16)" fill="url(#medic-pill-gradient)" />
                            <rect x="13" y="6" width="6" height="10" rx="3" transform="rotate(45 16 16)" fill="#fff" fillOpacity="0.7" />
                            <rect x="13" y="16" width="6" height="10" rx="3" transform="rotate(45 16 16)" fill="#fff" fillOpacity="0.2" />
                            <rect x="13" y="6" width="6" height="20" rx="3" transform="rotate(45 16 16)" stroke="#2193b0" strokeWidth="1.5" />
                        </svg>
                        {!collapsed && <span className="sidebar-logo-head">Medic</span>}
                    </div>
                    <button className="sidebar-toggle" onClick={() => setCollapsed((c) => !c)}>
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M7 15l5-5-5-5" stroke="#2193b0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                </div>
                <div className="sidebar-tabs">
                    {tabs.map(tab => (
                        <div
                            key={tab.key}
                            className={`sidebar-tab${activeTab === tab.key ? " active" : ""}`}
                            onClick={() => onTabChange(tab.key)}
                        >
                            <span className="sidebar-tab-icon">{tab.icon}</span>
                            {!collapsed && <span className="sidebar-tab-label">{tab.label}</span>}
                        </div>
                    ))}
                </div>
            </div>
            <div className="sidebar-bottom">
                <div className="sidebar-profile">
                    <img src={user?.avatar || "https://randomuser.me/api/portraits/women/44.jpg"} alt="Profile" className="sidebar-avatar" />
                    {!collapsed && <div className="sidebar-profile-info">
                        <div className="sidebar-profile-name">{user?.name || "Jane Doe"}</div>
                    </div>}
                </div>
                <button className="sidebar-logout" onClick={onLogout}>
                    <svg width="20" height="20" fill="none" viewBox="0 0 20 20"><path d="M13 15l5-5-5-5" stroke="#2193b0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M18 10H7" stroke="#2193b0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M7 4v12" stroke="#2193b0" strokeWidth="2" strokeLinecap="round" /></svg>
                    {!collapsed && <span>Logout</span>}
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
