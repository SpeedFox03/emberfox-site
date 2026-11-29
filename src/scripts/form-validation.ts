import { contactFieldErrors } from '../data/contact-validation.mjs';

export function initContactValidation(form: HTMLFormElement) {
  const fields = ['name', 'email'] as const;
  const input = (field: typeof fields[number]) => form.querySelector<HTMLInputElement>(`[name="${field}"]`)!;
  function show(field: typeof fields[number], message: string) {
    const control = input(field);
    const feedback = form.querySelector<HTMLElement>(`[data-field-error="${field}"]`)!;
    control.setCustomValidity(message);
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
    feedback.textContent = message;
    feedback.hidden = !message;
  }
  function validateField(field: typeof fields[number]) {
    const errors = contactFieldErrors(input('name').value, input('email').value);
    const message = errors[field] || (field === 'email' && input(field).validity.typeMismatch ? 'Veuillez saisir une adresse email valide, par exemple vous@exemple.be.' : '');
    show(field, message);
  }
  for (const field of fields) {
    const control = input(field);
    control.addEventListener('blur', () => validateField(field));
    control.addEventListener('input', () => {
      if (control.hasAttribute('aria-invalid')) validateField(field);
    });
    control.addEventListener('invalid', () => validateField(field));
  }
  form.addEventListener('reset', () => fields.forEach(field => show(field, '')));
  return {
    validate() {
      fields.forEach(validateField);
      return form.reportValidity();
    },
    showErrors(errors: unknown) {
      if (!errors || typeof errors !== 'object') return;
      for (const field of fields) {
        const message = (errors as Record<string, unknown>)[field];
        if (typeof message === 'string' && message) show(field, message);
      }
      form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
    },
  };
}
