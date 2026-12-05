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
const serialize = (a: any) => ({ ...a, monthly: Number(a.monthly), deposit: a.deposit === null ? null : Number(a.deposit), surcharges: a.surcharges.map((s: any) => ({ ...s, amount: Number(s.amount) })), bedspaces: a.bedspaces.map((b: any) => ({ ...b, monthly: Number(b.monthly), deposit: b.deposit === null ? null : Number(b.deposit) })) });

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
  } catch { return NextResponse.json({ error: "Apartment not found or update failed." }, { status: 404 }); }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try { await prisma.apartment.delete({ where: { id } }); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ error: "Apartment not found." }, { status: 404 }); }
}
