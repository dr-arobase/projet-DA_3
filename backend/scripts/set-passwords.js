import 'dotenv/config';
import bcrypt from 'bcrypt';
import { pool, closeDatabase } from '../serveur/src/config/db.js';

const args = process.argv.slice(2);
// L'option explicite évite qu'un simple lancement accidentel modifie tous les comptes.
const confirmed = args.includes('--oui');
const password = args.find((argument) => argument !== '--oui');

try {
  // Les mots de passe globaux de démonstration sont strictement réservés aux bases locales.
  if (process.env.NODE_ENV === 'production') {
    console.error('Refus : set-passwords.js ne peut pas être exécuté en production.');
    process.exitCode = 1;
  } else if (!confirmed) {
    console.error('Usage : node scripts/set-passwords.js <motDePasse> --oui');
    process.exitCode = 1;
  } else if (!password) {
    console.error('Un mot de passe est requis.');
    process.exitCode = 1;
  } else {
    const hash = await bcrypt.hash(password, 10);
    const { rowCount } = await pool.query('UPDATE app_user SET password_hash = $1', [hash]);
    console.log(`${rowCount} mot(s) de passe mis à jour.`);
  }
} finally {
  await closeDatabase();
}
