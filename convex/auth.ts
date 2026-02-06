import { convexAuth, createAccount, retrieveAccount } from "@convex-dev/auth/server";
import { ConvexCredentials } from "@convex-dev/auth/providers/ConvexCredentials";
import { Scrypt } from "lucia";
import { internal } from "./_generated/api";
import type { Value } from "convex/values";

const scrypt = new Scrypt();

export const { auth, signIn, signOut, store } = convexAuth({
  providers: [
    ConvexCredentials({
      id: "password",
      crypto: {
        hashSecret: (secret: string) => scrypt.hash(secret),
        verifySecret: (secret: string, hash: string) => scrypt.verify(hash, secret),
      },
      authorize: async (
        credentials: Partial<Record<string, Value | undefined>>,
        ctx,
      ) => {
        const flow = typeof credentials.flow === "string" ? credentials.flow : undefined;
        const username = typeof credentials.username === "string" ? credentials.username.trim() : undefined;
        const password = typeof credentials.password === "string" ? credentials.password : undefined;

        if (!username || !password) {
          throw new Error("Username and password are required");
        }

        const accountId = username.toLowerCase();

        if (flow === "signUp") {
          const inviteCode = credentials.inviteCode as string | undefined;
          if (!inviteCode) {
            throw new Error("Invite code is required");
          }

          // Atomically validate and consume invite code BEFORE creating account
          // to prevent race conditions where two signups use the same invite
          const inviteId = await ctx.runMutation(internal.inviteCodes.validateAndConsume, {
            code: inviteCode,
          });

          // Create account with username as ID and hashed password
          let result;
          try {
            result = await createAccount(ctx, {
              provider: "password",
              account: { id: accountId, secret: password },
              profile: {
                name: username, // preserve original casing
                email: `${accountId}@cardex.local`,
              },
              shouldLinkViaEmail: false,
            });
          } catch {
            throw new Error("Username already taken");
          }

          // Link the invite to the newly created user
          await ctx.runMutation(internal.inviteCodes.linkUser, {
            inviteId,
            userId: result.user._id,
          });

          return { userId: result.user._id };
        }

        // Default: signIn flow
        try {
          const result = await retrieveAccount(ctx, {
            provider: "password",
            account: { id: accountId, secret: password },
          });
          return { userId: result.user._id };
        } catch {
          throw new Error("Invalid username or password");
        }
      },
    }),
  ],
});
