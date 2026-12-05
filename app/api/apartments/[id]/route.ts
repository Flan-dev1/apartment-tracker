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

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { surcharges, bedspaces, ...data } = parsed.data;
  try {
    const apartment = await prisma.$transaction(async tx => {
      await tx.surcharge.deleteMany({ where: { apartmentId: id } });
      await tx.bedspaceOption.deleteMany({ where: { apartmentId: id } });
      return tx.apartment.update({ where: { id }, data: { ...data, surcharges: { create: surcharges }, bedspaces: { create: bedspaces } }, include });
    });
    return NextResponse.json(serialize(apartment));
  } catch {
    return NextResponse.json({ error: "Apartment not found or update failed." }, { status: 404 });
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    await prisma.apartment.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Apartment not found." }, { status: 404 });
  }
}
