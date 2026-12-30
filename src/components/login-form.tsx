"use client";

import { useActionState } from "react";
import { login, type AuthState } from "@/app/actions/auth";
import { StateMessage } from "@/components/state-message";
import { SubmitButton } from "@/components/submit-button";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/ui";

export function LoginForm() {
  const [state, formAction] = useActionState<AuthState, FormData>(login, {});

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="email" className={labelClass}>
          Adresse email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          className={inputClass}
          placeholder="prenom.nom@cotral.fr"
        />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Mot de passe
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={inputClass}
        />
      </div>
      <StateMessage state={state} />
      <SubmitButton className={`${primaryButtonClass} w-full`}>
        Se connecter
      </SubmitButton>
    </form>
  );
}
