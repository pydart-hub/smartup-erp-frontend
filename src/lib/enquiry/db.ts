import { PrismaClient } from "@/generated/enquiry-client/client";
import { createCloudflarePrismaProxy } from "@/lib/server/prismaProxy";

export const enquiryDb = createCloudflarePrismaProxy({
  ClientClass: PrismaClient,
  hyperdriveBinding: "HYPERDRIVE_ENQUIRY",
  envVarName: "ENQUIRY_DATABASE_URL",
});
