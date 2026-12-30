import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";
import { Card } from "@/components/ui";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/");

  return (
    <div className="mx-auto mt-10 max-w-sm">
      <Card className="p-6">
        <h1 className="mb-1 text-lg font-semibold text-slate-900">
          Connexion
        </h1>
        <p className="mb-5 text-sm text-slate-500">
          Accédez au pilotage de vos projets PLC.
        </p>
        <LoginForm />
      </Card>
      <Card className="mt-4 p-4 text-xs text-slate-500">
        <p className="mb-1 font-medium text-slate-600">
          Comptes de démonstration (base seedée)
        </p>
        <p>admin@cotral.fr · pctl@cotral.fr · marcom@cotral.fr · qualite@cotral.fr</p>
        <p>
          Mot de passe commun : <code>demo1234</code>
        </p>
      </Card>
    </div>
  );
}
