import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { peutModifier } from "@/lib/plc";
import { ProjectForm } from "@/components/project-form";
import { Card, PageTitle } from "@/components/ui";

export default async function NouveauProjetPage() {
  const user = await requireUser();
  if (!peutModifier(user.role)) redirect("/");

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle
        title="Nouveau projet"
        subtitle="Le cycle de vie PLC (DR0 → DR7) et la matrice des livrables seront instanciés automatiquement."
      />
      <Card className="p-6">
        <ProjectForm />
      </Card>
    </div>
  );
}
