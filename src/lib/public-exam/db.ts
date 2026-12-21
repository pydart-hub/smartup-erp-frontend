import { PrismaClient } from "@/generated/standalone-client/client";
import { createCloudflarePrismaProxy } from "@/lib/server/prismaProxy";

export const db = createCloudflarePrismaProxy({
  ClientClass: PrismaClient,
  hyperdriveBinding: "HYPERDRIVE_STANDALONE",
  envVarName: "STANDALONE_DATABASE_URL",
});
