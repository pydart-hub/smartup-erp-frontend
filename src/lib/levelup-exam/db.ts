import { PrismaClient } from "@/generated/levelup-client/client";
import { createCloudflarePrismaProxy } from "@/lib/server/prismaProxy";

export const levelupDb = createCloudflarePrismaProxy({
  ClientClass: PrismaClient,
  hyperdriveBinding: "HYPERDRIVE_LEVELUP",
  envVarName: "LEVELUP_DATABASE_URL",
});
