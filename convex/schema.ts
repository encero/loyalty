import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export const codeFormatValidator = v.union(
  v.literal("CODE128"),
  v.literal("EAN13"),
  v.literal("EAN8"),
  v.literal("UPC"),
  v.literal("CODE39"),
  v.literal("QR")
);

export default defineSchema({
  ...authTables,
  inviteCodes: defineTable({
    code: v.string(),
    usedBy: v.optional(v.id("users")),
    usedAt: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_code", ["code"]),
  cards: defineTable({
    userId: v.string(), // Owner of the card
    name: v.string(), // "Starbucks Rewards"
    code: v.string(), // Actual barcode/QR value
    codeFormat: codeFormatValidator,
    color: v.string(), // Hex color
    icon: v.string(), // Emoji
    lastUsed: v.number(), // Unix timestamp
    createdAt: v.number(), // Unix timestamp
    usageCount: v.number(), // Times accessed
    isFavorite: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_user_lastUsed", ["userId", "lastUsed"]),
});
