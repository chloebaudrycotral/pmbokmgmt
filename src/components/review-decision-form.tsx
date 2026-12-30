"use client";

import { useActionState } from "react";
import {
  deciderRevue,
  type ActionState,
} from "@/app/actions/projets";
import { StateMessage } from "@/components/state-message";
import { SubmitButton } from "@/components/submit-button";
import {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/ui";

export function ReviewDecisionForm({ reviewId }: { reviewId: string }) {
  const [stateApprobation, actionApprobation] = useActionState<
    ActionState,
    FormData
  >(deciderRevue, {});
  const [stateRejet, actionRejet] = useActionState<ActionState, FormData>(
    deciderRevue,
    {},
  );

  return (
    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <form action={actionApprobation} className="space-y-2">
        <input type="hidden" name="reviewId" value={reviewId} />
        <input type="hidden" name="decision" value="APPROUVE" />
        <input
          name="commentaire"
          className={inputClass}
          placeholder="Commentaire d'approbation (optionnel)"
        />
        <SubmitButton
          className={primaryButtonClass}
          pendingLabel="En cours…"
        >
          Approuver le jalon
        </SubmitButton>
        <StateMessage state={stateApprobation} />
      </form>
      <form action={actionRejet} className="space-y-2">
        <input type="hidden" name="reviewId" value={reviewId} />
        <input type="hidden" name="decision" value="REJETE" />
        <input
          name="commentaire"
          className={inputClass}
          placeholder="Motif du rejet (optionnel)"
        />
        <SubmitButton
          className={secondaryButtonClass}
          pendingLabel="En cours…"
        >
          Rejeter le jalon
        </SubmitButton>
        <StateMessage state={stateRejet} />
      </form>
    </div>
  );
}
