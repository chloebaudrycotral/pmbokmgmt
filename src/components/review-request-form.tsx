"use client";

import { useActionState } from "react";
import {
  demanderRevue,
  type ActionState,
} from "@/app/actions/projets";
import { StateMessage } from "@/components/state-message";
import { SubmitButton } from "@/components/submit-button";
import { primaryButtonClass } from "@/components/ui";

export function ReviewRequestForm({ gateId }: { gateId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    demanderRevue,
    {},
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="gateId" value={gateId} />
      <SubmitButton
        className={primaryButtonClass}
        pendingLabel="Soumission…"
      >
        Soumettre au comité
      </SubmitButton>
      <StateMessage state={state} />
    </form>
  );
}
