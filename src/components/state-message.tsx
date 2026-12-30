import type { ActionState } from "@/app/actions/projets";

export function StateMessage({ state }: { state: ActionState }) {
  if (state.erreur) {
    return (
      <p role="alert" className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
        {state.erreur}
      </p>
    );
  }
  if (state.succes) {
    return (
      <p role="status" className="mt-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">
        {state.succes}
      </p>
    );
  }
  return null;
}
