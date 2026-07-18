import { ContactLeadStatus, ContactLeadType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type CreateContactLeadInput = {
  name: string;
  email: string;
  company?: string | null;
  fleetSize?: string | null;
  type?: "enterprise" | "general";
  source?: string;
};

export async function createContactLead(input: CreateContactLeadInput) {
  return prisma.contactLead.create({
    data: {
      name: input.name,
      email: input.email,
      company: input.company ?? null,
      fleetSize: input.fleetSize ?? null,
      type:
        input.type === "general" ? ContactLeadType.general : ContactLeadType.enterprise,
      source: input.source ?? "web",
      status: ContactLeadStatus.new,
    },
  });
}

export function isContactLeadStatus(v: string): v is ContactLeadStatus {
  return v === "new" || v === "in_progress" || v === "closed";
}
