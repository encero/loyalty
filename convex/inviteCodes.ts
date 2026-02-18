import { internalQuery, internalMutation, mutation } from "./_generated/server";
import { v } from "convex/values";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no O/0/I/1

function generateCode(): string {
  const chars: string[] = [];
  const maxUnbiased = 256 - (256 % ALPHABET.length); // 256 - (256 % 30) = 240
  while (chars.length < 8) {
    const bytes = new Uint8Array(1);
    crypto.getRandomValues(bytes);
    if (bytes[0] < maxUnbiased) {
      chars.push(ALPHABET[bytes[0] % ALPHABET.length]);
    }
  }
  return chars.join("");
}

export const validate = internalQuery({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const invite = await ctx.db
      .query("inviteCodes")
      .withIndex("by_code", (q) => q.eq("code", code.toUpperCase()))
      .unique();
    if (!invite) return null;
    if (invite.usedBy) return null;
    return invite;
  },
});

export const validateAndConsume = internalMutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const invite = await ctx.db
      .query("inviteCodes")
      .withIndex("by_code", (q) => q.eq("code", code.toUpperCase()))
      .unique();
    if (!invite || invite.usedBy) {
      throw new Error("Invalid or already used invite code");
    }
    await ctx.db.patch(invite._id, { usedAt: Date.now() });
    return invite._id;
  },
});

export const linkUser = internalMutation({
  args: { inviteId: v.id("inviteCodes"), userId: v.id("users") },
  handler: async (ctx, { inviteId, userId }) => {
    await ctx.db.patch(inviteId, { usedBy: userId });
  },
});

export const create = mutation({
  args: { count: v.optional(v.number()) },
  handler: async (ctx, { count }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }
    const n = count ?? 1;
    const codes: string[] = [];
    for (let i = 0; i < n; i++) {
      const code = generateCode();
      await ctx.db.insert("inviteCodes", {
        code,
        createdAt: Date.now(),
      });
      codes.push(code);
    }
    return codes;
  },
});
