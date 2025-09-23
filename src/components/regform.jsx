import React, { useState } from "react";
import "./regform.css";

const RegForm = ({ onRegisterSuccess, showToast }) => {
    const [form, setForm] = useState({ firstName: '', lastName: '', password: '', avatar: '' });
    const [errors, setErrors] = useState({});
    const [avatarPreview, setAvatarPreview] = useState("https://randomuser.me/api/portraits/women/44.jpg");
    const [avatarFile, setAvatarFile] = useState(null);
    const [loading, setLoading] = useState(false);

    const validate = () => {
        const errs = {};
        if (!form.firstName.trim()) errs.firstName = "First name is required";
        if (!form.lastName.trim()) errs.lastName = "Last name is required";
        if (!form.password || form.password.length < 6) errs.password = "Password must be at least 6 characters";
        if (!form.avatar) errs.avatar = "Profile picture is required";
        return errs;
    };

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleAvatarChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            setForm({ ...form, avatar: file });
            setAvatarFile(file);
            setAvatarPreview(URL.createObjectURL(file));
        } else {
            setErrors({ ...errors, avatar: "Please select a valid image file" });
        }
    };

    const toBase64 = file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errs = validate();
        setErrors(errs);
        if (Object.keys(errs).length === 0) {
            setLoading(true);
            let avatarBase64 = "";
            if (avatarFile) {
                avatarBase64 = await toBase64(avatarFile);
            }
            // Save to backend
            try {
                await fetch('http://localhost:5050/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        full_name: form.firstName + ' ' + form.lastName,
                        password: form.password,
                        profile_pic: avatarBase64
                    })
                });
            } catch (err) {
                setErrors({ submit: 'Registration failed. Try again.' });
                if (showToast) showToast('Registration failed. Try again.', 'error');
                setLoading(false);
                return;
            }
            setLoading(false);
            if (onRegisterSuccess) onRegisterSuccess({
                name: form.firstName + ' ' + form.lastName,
                avatar: avatarPreview
            });
        }
    };

    return (
        <div className="regform-container">
            <div className="regform-header-bar">
                <button className="home-login-btn regform-header-btn" onClick={() => window.location.href = '/login'}>Login</button>
            </div>
            <div className="regform-card">
                <h2 className="regform-title">Registration Form</h2>
                <div className="regform-avatar-wrapper">
                    <img
                        src={avatarPreview}
                        alt="Profile"
                        className="regform-avatar"
                    />
                    <span className="regform-edit-icon">
                        <label htmlFor="avatar-upload" style={{ cursor: 'pointer' }}>
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="10" cy="10" r="10" fill="#00BCD4" />
                                <path d="M13.5 7.5L12.5 6.5C12.2239 6.22386 11.7761 6.22386 11.5 6.5L7 11V13H9L13.5 8.5C13.7761 8.22386 13.7761 7.77614 13.5 7.5Z" fill="white" />
                            </svg>
                            <input
                                id="avatar-upload"
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={handleAvatarChange}
                            />
                        </label>
                    </span>
                </div>
                {errors.avatar && <div className="regform-error">{errors.avatar}</div>}
                <form className="regform-form" onSubmit={handleSubmit}>
                    <input
                        type="text"
                        name="firstName"
                        placeholder="First Name"
                        className="regform-input"
                        value={form.firstName}
                        onChange={handleChange}
                    />
                    {errors.firstName && <div className="regform-error">{errors.firstName}</div>}
                    <input
                        type="text"
                        name="lastName"
                        placeholder="Last Name"
                        className="regform-input"
                        value={form.lastName}
                        onChange={handleChange}
                    />
                    {errors.lastName && <div className="regform-error">{errors.lastName}</div>}
                    <input
                        type="password"
                        name="password"
                        placeholder="Password"
                        className="regform-input"
                        value={form.password}
                        onChange={handleChange}
                    />
                    {errors.password && <div className="regform-error">{errors.password}</div>}
                    {errors.submit && <div className="regform-error">{errors.submit}</div>}
                    <button type="submit" className="regform-button" disabled={loading}>{loading ? 'Registering...' : 'Register'}</button>
                </form>
            </div>
        </div>
    );
};

export default RegForm;
