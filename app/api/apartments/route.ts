import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  address: z.string().max(240).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  deposit: z.number().nonnegative().optional().nullable(),
  monthly: z.number().nonnegative(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  surcharges: z.array(z.object({ months: z.number().int().positive(), amount: z.number().nonnegative(), label: z.string().max(80).optional() })).default([]),
  bedspaces: z.array(z.object({ name: z.string().min(1).max(80), capacity: z.number().int().positive().optional().nullable(), monthly: z.number().nonnegative(), deposit: z.number().nonnegative().optional().nullable() })).default([])
});

const include = { surcharges: true, bedspaces: true } as const;
type ApartmentWithRelations = Prisma.ApartmentGetPayload<{ include: typeof include }>;

const serialize = (apartment: ApartmentWithRelations) => ({
  ...apartment,
  monthly: Number(apartment.monthly),
  deposit: apartment.deposit === null ? null : Number(apartment.deposit),
  surcharges: apartment.surcharges.map(surcharge => ({
    ...surcharge,
    amount: Number(surcharge.amount)
  })),
  bedspaces: apartment.bedspaces.map(bedspace => ({
    ...bedspace,
    monthly: Number(bedspace.monthly),
    deposit: bedspace.deposit === null ? null : Number(bedspace.deposit)
  }))
});

export async function GET() {
  const apartments = await prisma.apartment.findMany({ include, orderBy: { updatedAt: "desc" } });
  return NextResponse.json(apartments.map(serialize));
}

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { surcharges, bedspaces, ...data } = parsed.data;
  const apartment = await prisma.apartment.create({
    data: {
      ...data,
      surcharges: { create: surcharges },
      bedspaces: { create: bedspaces }
    },
    include
  });
  return NextResponse.json(serialize(apartment), { status: 201 });
}
