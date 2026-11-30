import React, { useState } from "react";

export default function Avatar({ user, size = "sm", className = "" }) {
  const [imgError, setImgError] = useState(false);

  const sizes = {
    sm: "w-8 h-8 text-sm rounded-lg",
    md: "w-10 h-10 text-base rounded-xl",
    lg: "w-16 h-16 sm:w-20 sm:h-20 text-2xl sm:text-3xl rounded-2xl",
  };

  const sizeCls = sizes[size] || sizes.sm;
  const initial = user?.username?.charAt(0)?.toUpperCase() || "U";

  if (user?.avatarUrl && !imgError) {
    return (
      <img
        src={user.avatarUrl}
        alt={`${user.username || "User"} avatar`}
        onError={() => setImgError(true)}
        referrerPolicy="no-referrer"
        className={`${sizeCls} object-cover border border-white/[0.15] shrink-0 bg-slate-800 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeCls} bg-gradient-to-br from-slate-700 to-slate-900 border border-white/[0.15] flex items-center justify-center font-bold text-white shadow-inner shrink-0 ${className}`}
    >
      {initial}
    </div>
  );
}
