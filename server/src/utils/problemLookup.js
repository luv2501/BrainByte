import mongoose from "mongoose";

/**
 * Escapes special RegExp metacharacters in user-supplied search strings
 * to prevent MongoDB invalid regex errors and ReDoS.
 */
export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Builds a MongoDB query matching either a valid ObjectId or normalized problem slug.
 */
export function buildProblemLookupQuery(identifier) {
  const trimmed = String(identifier || "").trim();
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return { _id: trimmed };
  }
  return { slug: trimmed.toLowerCase() };
}
