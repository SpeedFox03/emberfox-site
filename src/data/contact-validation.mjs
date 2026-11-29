/** @param {unknown} name @param {unknown} email */
export function contactFieldErrors(name, email) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  const errors = { name: '', email: '' };
  if (!cleanName) errors.name = 'Veuillez renseigner votre nom.';
  else if (cleanName.length > 100) errors.name = 'Votre nom ne doit pas dépasser 100 caractères.';
  else if (/[\r\n]/.test(cleanName)) errors.name = 'Veuillez saisir votre nom sur une seule ligne.';
  if (!cleanEmail) errors.email = 'Veuillez renseigner votre adresse email.';
  else if (cleanEmail.length > 200) errors.email = 'Votre adresse email ne doit pas dépasser 200 caractères.';
  else if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(cleanEmail)) errors.email = 'Veuillez saisir une adresse email valide, par exemple vous@exemple.be.';
  return errors;
}
