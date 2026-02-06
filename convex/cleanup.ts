import { v } from "convex/values";
import { Scrypt } from "lucia";
import { internalMutation } from "./_generated/server";

/**
 * Reset password for a given username.
 *
 * Run via:  npx convex run cleanup:resetPassword '{"username":"alice","newPassword":"hunter2"}'
 */
export const resetPassword = internalMutation({
  args: { username: v.string(), newPassword: v.string() },
  handler: async (ctx, { username, newPassword }) => {
    const accountId = username.toLowerCase();
    const account = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "password").eq("providerAccountId", accountId)
      )
      .unique();
    if (!account) {
      throw new Error(`No account found for username "${username}"`);
    }
    const hash = await new Scrypt().hash(newPassword);
    await ctx.db.patch(account._id, { secret: hash });
    return { ok: true, accountId };
  },
});

/**
 * Delete all anonymous auth accounts and their connected data:
 * cards, invite codes, auth sessions, auth refresh tokens, and auth accounts.
 *
 * Run via:  npx convex run cleanup:deleteAnonymousUsers
 */
export const deleteAnonymousUsers = internalMutation({
  args: {},
  handler: async (ctx) => {
    const anonymousUsers = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("isAnonymous"), true))
      .collect();

    const anonUserIds = new Set(anonymousUsers.map((u) => u._id));

    let deletedUsers = 0;
    let deletedCards = 0;
    let deletedSessions = 0;
    let deletedRefreshTokens = 0;
    let deletedAccounts = 0;
    let deletedInvites = 0;

    // cards.userId stores identity.subject which is "userId|sessionId",
    // so we need to check the prefix against each anonymous user ID.
    const allCards = await ctx.db.query("cards").collect();
    for (const card of allCards) {
      const ownerUserId = card.userId.split("|")[0];
      if (anonUserIds.has(ownerUserId as typeof anonymousUsers[number]["_id"])) {
        await ctx.db.delete(card._id);
        deletedCards++;
      }
    }

    for (const user of anonymousUsers) {
      // Delete invite codes consumed by this user
      const invites = await ctx.db.query("inviteCodes").collect();
      for (const invite of invites) {
        if (invite.usedBy === user._id) {
          await ctx.db.delete(invite._id);
          deletedInvites++;
        }
      }

      // Delete auth sessions and their refresh tokens
      const sessions = await ctx.db
        .query("authSessions")
        .withIndex("userId", (q) => q.eq("userId", user._id))
        .collect();
      for (const session of sessions) {
        const tokens = await ctx.db
          .query("authRefreshTokens")
          .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
          .collect();
        for (const token of tokens) {
          await ctx.db.delete(token._id);
          deletedRefreshTokens++;
        }
        await ctx.db.delete(session._id);
        deletedSessions++;
      }

      // Delete auth accounts
      const accounts = await ctx.db
        .query("authAccounts")
        .withIndex("userIdAndProvider", (q) => q.eq("userId", user._id))
        .collect();
      for (const account of accounts) {
        await ctx.db.delete(account._id);
        deletedAccounts++;
      }

      // Delete the user
      await ctx.db.delete(user._id);
      deletedUsers++;
    }

    return {
      deletedUsers,
      deletedCards,
      deletedSessions,
      deletedRefreshTokens,
      deletedAccounts,
      deletedInvites,
    };
  },
});
