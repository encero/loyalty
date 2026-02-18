import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { codeFormatValidator } from "./schema";

/**
 * List all cards for the current authenticated user.
 * Returns cards sorted by lastUsed in descending order (most recent first).
 * Returns an empty array if user is not authenticated.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const cards = await ctx.db
      .query("cards")
      .withIndex("by_user_lastUsed", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    return cards;
  },
});

/**
 * Create a new loyalty card for the current user.
 */
export const create = mutation({
  args: {
    name: v.string(),
    code: v.string(),
    codeFormat: codeFormatValidator,
    color: v.string(),
    icon: v.string(),
    isFavorite: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    if (args.name.length > 200) throw new Error("Name too long");
    if (args.code.length > 2000) throw new Error("Code too long");
    if (args.color.length > 20) throw new Error("Color too long");
    if (args.icon.length > 50) throw new Error("Icon too long");

    const now = Date.now();

    const cardId = await ctx.db.insert("cards", {
      userId,
      name: args.name,
      code: args.code,
      codeFormat: args.codeFormat,
      color: args.color,
      icon: args.icon,
      isFavorite: args.isFavorite ?? false,
      createdAt: now,
      lastUsed: now,
      usageCount: 0,
    });

    return cardId;
  },
});

/**
 * Update an existing card. Only the owner can update their cards.
 */
export const update = mutation({
  args: {
    id: v.id("cards"),
    name: v.optional(v.string()),
    code: v.optional(v.string()),
    codeFormat: v.optional(codeFormatValidator),
    color: v.optional(v.string()),
    icon: v.optional(v.string()),
    isFavorite: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const card = await ctx.db.get(args.id);
    if (!card) {
      throw new Error("Card not found");
    }

    if (card.userId !== userId) {
      throw new Error("Not authorized to update this card");
    }

    if (args.name !== undefined && args.name.length > 200) throw new Error("Name too long");
    if (args.code !== undefined && args.code.length > 2000) throw new Error("Code too long");
    if (args.color !== undefined && args.color.length > 20) throw new Error("Color too long");
    if (args.icon !== undefined && args.icon.length > 50) throw new Error("Icon too long");

    const updates: Record<string, unknown> = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.code !== undefined) updates.code = args.code;
    if (args.codeFormat !== undefined) updates.codeFormat = args.codeFormat;
    if (args.color !== undefined) updates.color = args.color;
    if (args.icon !== undefined) updates.icon = args.icon;
    if (args.isFavorite !== undefined) updates.isFavorite = args.isFavorite;
    if (Object.keys(updates).length > 0) {
      await ctx.db.patch(args.id, updates);
    }

    return args.id;
  },
});

/**
 * Delete a card. Only the owner can delete their cards.
 */
export const remove = mutation({
  args: {
    id: v.id("cards"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const card = await ctx.db.get(args.id);
    if (!card) {
      throw new Error("Card not found");
    }

    if (card.userId !== userId) {
      throw new Error("Not authorized to delete this card");
    }

    await ctx.db.delete(args.id);

    return args.id;
  },
});

/**
 * Mark a card as used. Updates lastUsed timestamp and increments usageCount.
 * Only the owner can mark their cards as used.
 */
export const markUsed = mutation({
  args: {
    id: v.id("cards"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const card = await ctx.db.get(args.id);
    if (!card) {
      throw new Error("Card not found");
    }

    if (card.userId !== userId) {
      throw new Error("Not authorized to update this card");
    }

    await ctx.db.patch(args.id, {
      lastUsed: Date.now(),
      usageCount: card.usageCount + 1,
    });

    return args.id;
  },
});
