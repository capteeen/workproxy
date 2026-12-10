"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import styles from "./account.module.css";

export type ProfileFields = {
  name: string;
  email: string;
  phone: string;
  country: string;
  bio: string;
  resumeUrl: string;
  twitterUrl: string;
  skills: string[];
};

export default function ProfileSettings({ profile }: { profile: ProfileFields }) {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [bio, setBio] = useState(profile.bio);
  const [resumeUrl, setResumeUrl] = useState(profile.resumeUrl);
  const [twitterUrl, setTwitterUrl] = useState(profile.twitterUrl);
  const [skills, setSkills] = useState(profile.skills);
  const [newSkill, setNewSkill] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const addSkill = () => {
    const skill = newSkill.trim();
    if (!skill) return;
    setSkills((current) => [...current, skill]);
    setNewSkill("");
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, name, bio, resumeUrl, twitterUrl, skills }),
      });
      if (!response.ok) {
        setError("Profile could not be saved.");
        return;
      }
      setMessage("Profile saved.");
    } catch {
      setError("Profile could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="profile-settings">
      <div className={styles.eyebrow}>ACCOUNT</div>
      <h1 className={styles.hey}>Profile</h1>
      <p className={styles.sub}>
        {profile.country ? `${profile.country} · ` : ""}
        {profile.email}
      </p>
      <section className={styles.panel}>
        <form
          className={styles.profileForm}
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label>
            Full name
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </label>
          <label>
            Email
            <input value={profile.email} disabled />
          </label>
          <label>
            Phone (WhatsApp)
            <input value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" />
          </label>
          <label>
            Bio
            <textarea rows={3} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="A short description of your work" />
          </label>
          <label>
            Resume / portfolio URL
            <input value={resumeUrl} onChange={(event) => setResumeUrl(event.target.value)} placeholder="https://" inputMode="url" />
          </label>
          <label>
            X / Twitter URL
            <input value={twitterUrl} onChange={(event) => setTwitterUrl(event.target.value)} placeholder="https://x.com/" inputMode="url" />
          </label>
          <div>
            <span className={styles.quick}>Skills</span>
            <div className={styles.skillRow}>
              {skills.length === 0 && <span className={styles.pill}>No skills yet</span>}
              {skills.map((skill, index) => (
                <button
                  key={`${skill}-${index}`}
                  type="button"
                  className={styles.pill}
                  aria-label={`Remove ${skill}`}
                  onClick={() => setSkills((current) => current.filter((item) => item !== skill))}
                >
                  {skill} ×
                </button>
              ))}
            </div>
            <div className={styles.skillAdd}>
              <input
                value={newSkill}
                placeholder="Data annotation"
                onChange={(event) => setNewSkill(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSkill();
                  }
                }}
              />
              <button type="button" className={styles.preset} onClick={addSkill}>Add skill</button>
            </div>
          </div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.note} role="status">{message}</p>}
          <button id="save-profile" className={styles.save} type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </section>
      <button type="button" className={styles.signOut} onClick={() => signOut({ callbackUrl: "/auth/login" })}>
        Sign out
      </button>
    </div>
  );
}
