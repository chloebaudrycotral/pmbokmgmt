"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  clearSessionCookie,
  createSessionToken,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { estRole } from "@/lib/plc";

const loginSchema = z.object({
  email: z.string().email("Adresse email invalide."),
  password: z.string().min(1, "Mot de passe requis."),
});

export interface AuthState {
  erreur?: string;
}

export async function login(
  _precedent: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const resultat = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!resultat.success) {
    return { erreur: resultat.error.issues[0]?.message ?? "Entrée invalide." };
  }

  const user = await db.user.findUnique({
    where: { email: resultat.data.email.toLowerCase() },
  });
  if (
    !user ||
    !user.actif ||
    !(await verifyPassword(resultat.data.password, user.passwordHash)) ||
    !estRole(user.role)
  ) {
    return { erreur: "Email ou mot de passe incorrect." };
  }

  const token = await createSessionToken({
    userId: user.id,
    email: user.email,
    nom: user.nom,
    role: user.role,
  });
  await setSessionCookie(token);
  redirect("/");
}

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
