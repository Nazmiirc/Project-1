"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Camera, CheckCircle2, KeyRound, Loader2, User as UserIcon } from "lucide-react";
import { formatWibTime } from "@/lib/time";

function initials(name) {
  return (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("File bukan gambar yang valid."));
    };
    img.src = url;
  });
}

async function compressPhoto(file) {
  const img = await loadImage(file);
  const maxSize = 720;
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("Gagal memproses gambar.");
  return blob;
}

function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("Konfirmasi password baru tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/me/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengubah password.");
      } else {
        setSuccess("Password berhasil diperbarui.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Password Saat Ini
        </label>
        <input
          type="password"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="field"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Password Baru
        </label>
        <input
          type="password"
          required
          minLength={6}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="field"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Konfirmasi Password Baru
        </label>
        <input
          type="password"
          required
          minLength={6}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="field"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="btn-primary w-full"
      >
        {loading ? "Menyimpan..." : "Simpan Password Baru"}
      </button>
    </form>
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [bio, setBio] = useState("");
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [attendance, setAttendance] = useState(null);
  const inputRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/profile");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat profil.");
      setProfile(json.user);
      setBio(json.user.bio || "");
      setPreview(json.user.imageUrl || "");
    } catch (err) {
      setError(err.message || "Gagal memuat profil.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/attendances/active")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled) setAttendance(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const todayRecord = attendance?.today_record;
  const clockIn = attendance?.active_session?.clock_in_at || todayRecord?.clock_in_at;
  const clockOut = attendance?.active_session?.clock_out_at || todayRecord?.clock_out_at;
  const attendanceStatus = attendance?.active_session
    ? "Sedang bekerja"
    : attendance?.today_record
      ? "Sudah absen hari ini"
      : "Belum absen hari ini";

  function onPickFile(e) {
    const selected = e.target.files?.[0] || null;
    setError("");
    setMsg("");
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setError("Format foto harus JPG, PNG, atau WebP.");
      e.target.value = "";
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      e.target.value = "";
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function onUploadPhoto() {
    if (!file) return;
    setUploading(true);
    setError("");
    setMsg("");
    try {
      const compressed = await compressPhoto(file);
      const form = new FormData();
      form.append("file", compressed, "profile.jpg");
      const res = await fetch("/api/profile/photo", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengunggah foto profil.");

      setProfile((prev) => ({ ...prev, imageUrl: json.imageUrl, image: json.image }));
      setPreview(json.imageUrl || "");
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setMsg("Foto profil diperbarui.");
    } catch (err) {
      setError(err.message || "Gagal mengunggah foto profil.");
    } finally {
      setUploading(false);
    }
  }

  async function onSaveBio(e) {
    e.preventDefault();
    setSavingBio(true);
    setError("");
    setMsg("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan bio.");
      setProfile((prev) => ({ ...prev, bio: json.user.bio }));
      setMsg("Bio diperbarui.");
    } catch (err) {
      setError(err.message || "Gagal menyimpan bio.");
    } finally {
      setSavingBio(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4" aria-busy="true" aria-label="Memuat profil">
        <div className="glass p-6 space-y-4">
          <div className="skeleton h-8 w-40" />
          <div className="skeleton h-24 w-24 rounded-full" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-10 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-slate-600 transition hover:bg-white/60 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>
        {(profile?.role === "admin" || profile?.role === "super_admin") && (
          <Link
            href="/admin"
            className="rounded-lg px-2 py-1 text-sm font-medium text-purple-700 transition hover:bg-white/60"
          >
            Panel Admin
          </Link>
        )}
      </div>

      {msg && (
        <div className="glass-soft flex items-start gap-2 border-emerald-200 bg-emerald-50/80 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {error && (
        <div className="glass-soft flex items-start gap-2 border-red-200 bg-red-50/80 p-3 text-sm text-red-700">
          <UserIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="glass p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="relative shrink-0">
            <div className="h-28 w-28 overflow-hidden rounded-3xl border border-white/60 bg-slate-100 shadow-inner">
              {preview ? (
                <img
                  src={preview}
                  alt={profile?.name || "Foto profil"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-purple-600 to-purple-800 text-3xl font-bold text-white">
                  {initials(profile?.name)}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="absolute -bottom-2 -right-2 rounded-full bg-purple-700 p-2 text-white shadow-lg transition hover:bg-purple-800 active:scale-95"
              title="Ubah foto profil"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={onPickFile}
            />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold text-slate-900">{profile?.name}</h1>
            <p className="mt-1 text-sm text-slate-600">{profile?.email}</p>
            <p className="mt-1 font-mono text-xs text-slate-500">NIP {profile?.nip} · {profile?.role}</p>

            <div className="mt-4">
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="bio" className="block text-sm font-medium text-slate-700">
                  Bio
                </label>
                <span className="text-xs text-slate-500">{bio.length}/200</span>
              </div>
              <textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={200}
                rows={3}
                placeholder="Tulis bio singkat (jabatan, hobi, atau semacamnya)"
                className="field resize-none"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/70 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white disabled:opacity-60"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                {uploading ? "Mengunggoh..." : file ? "Unggah Foto" : "Pilih Foto"}
              </button>
              {file && (
                <button
                  type="button"
                  onClick={onUploadPhoto}
                  disabled={uploading}
                  className="btn-primary"
                >
                  Simpan Foto
                </button>
              )}
              <button
                type="button"
                onClick={onSaveBio}
                disabled={savingBio}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-purple-900 disabled:opacity-60"
              >
                {savingBio ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Simpan Bio
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Foto diproses otomatis (maks. 720px) dan disimpan privat. Bio maksimal 200 karakter.
            </p>
          </div>
        </div>
      </div>

      <div className="glass p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Absensi Hari Ini
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {attendanceStatus}
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-purple-700 transition hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-500/10"
          >
            Buka Absensi →
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
            <div className="text-slate-500 dark:text-slate-400">Clock In</div>
            <div className="mt-0.5 font-medium text-slate-900 dark:text-white">
              {clockIn ? formatWibTime(clockIn) : "-"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
            <div className="text-slate-500 dark:text-slate-400">Clock Out</div>
            <div className="mt-0.5 font-medium text-slate-900 dark:text-white">
              {clockOut ? formatWibTime(clockOut) : "-"}
            </div>
          </div>
        </div>
      </div>

      <div className="glass p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-purple-600 dark:text-purple-300" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Keamanan</h2>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Ganti password akun Anda.
        </p>
        <div className="mt-4">
          <PasswordForm />
        </div>
      </div>
    </div>
  );
}