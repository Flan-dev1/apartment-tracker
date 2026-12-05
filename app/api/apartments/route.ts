import { NextRequest, NextResponse } from "next/server";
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
const serialize = (a: any) => ({
  ...a, monthly: Number(a.monthly), deposit: a.deposit === null ? null : Number(a.deposit),
  surcharges: a.surcharges.map((s: any) => ({ ...s, amount: Number(s.amount) })),
  bedspaces: a.bedspaces.map((b: any) => ({ ...b, monthly: Number(b.monthly), deposit: b.deposit === null ? null : Number(b.deposit) }))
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
