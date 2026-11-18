import bcrypt from 'bcrypt';
import { signToken } from '../utils/jwt.js';
import * as userModel from '../models/user.model.js';
import { pool as db } from '../config/db.js';
import { AVATARS_DIR, AVATARS_URL, AVATAR_TYPES, isImage } from '../middleware/upload.middleware.js';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';

// Le même coût bcrypt pour un matricule inconnu évite de révéler son existence par le temps de réponse.
const DUMMY_PASSWORD_HASH = await bcrypt.hash('identifiants-invalides', 10);

export const loginUser = async (badge_number, password) => {
  // 1. Recherche de l'utilisateur actif dans app_user
  const result = await db.query(
<<<<<<< HEAD
    'SELECT id, first_name, last_name, badge_number, password_hash, role, grade, avatar_url, session_version FROM app_user WHERE badge_number = $1 AND is_active = true',
=======
    'SELECT id, first_name, last_name, badge_number, password_hash, role, grade, avatar_url, totp_active FROM app_user WHERE badge_number = $1 AND is_active = true',
>>>>>>> main
    [badge_number]
  );

  const user = result.rows[0];
  // Les comptes inconnus et ceux sans mot de passe GitHub passent aussi par bcrypt.
  const passwordHash = user?.password_hash || DUMMY_PASSWORD_HASH;
  const isPasswordValid = await bcrypt.compare(password, passwordHash);
  if (!user || !user.password_hash || !isPasswordValid) {
    throw new Error('INVALID_CREDENTIALS');
  }

  // 3. Génération du jeton JWT
  const token = signToken({
    id: user.id,
    badge_number: user.badge_number,
    role: user.role,
    grade: user.grade,
    // La version intégrée au jeton permet de révoquer toutes les sessions d'un compte.
    session_version: Number(user.session_version ?? 0),
  });

  // 4. Retour des données structurées
  return {
    message: 'Connexion réussie',
    token,
    user: {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      badge_number: user.badge_number,
      role: user.role,
      grade: user.grade,
      avatar_url: user.avatar_url ?? null,
      totp_active: user.totp_active === true
    }
  };
};

// Connexion par GitHub : retrouve le compte lié au profil GitHub, ou le crée à la
// première connexion avec le rôle par défaut (policier, voir docs/03-conception.md).
export const loginWithGithub = async ({ id, login, name, email }) => {
  let user = await userModel.findByGithubId(id);

  if (!user) {
    // « Ada Lovelace » -> Ada / Lovelace; sans nom affiché, on prend l'identifiant GitHub
    const [first_name, ...rest] = (name?.trim() || login).split(/\s+/);
    // Courriel public s'il est libre, sinon l'adresse « noreply » propre à ce compte GitHub
    const emailLibre = email && !(await userModel.emailExists(email));
    user = await userModel.createFromGithub({
      github_id: id,
      first_name: first_name.slice(0, 100),
      last_name: rest.join(' ').slice(0, 100),
      email: emailLibre ? email : `${id}+${login}@users.noreply.github.com`,
    });
  }

  if (!user.is_active) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const token = signToken({
    id: user.id,
    badge_number: user.badge_number,
    role: user.role,
    grade: user.grade,
    // Les sessions GitHub suivent les mêmes règles de révocation que les autres comptes.
    session_version: Number(user.session_version ?? 0),
  });
  return { token, user: publicProfile(user) };
};

export const logoutUser = async (userId) => {
  // Invalide les jetons copiés auparavant, pas seulement le cookie du navigateur courant.
  await db.query(
    'UPDATE app_user SET session_version = session_version + 1 WHERE id = $1',
    [userId]
  );
  return {
    message: 'Déconnexion réussie.'
  };
};

// Profil de l'agent connecté, relu en base : un compte désactivé depuis la
// connexion perd sa session même si son jeton n'a pas encore expiré.
export const getCurrentUser = async (userId) => {
  const user = await userModel.findById(userId);
  if (!user || !user.is_active) {
    throw new Error('INVALID_CREDENTIALS');
  }
  return publicProfile(user);
};

const publicProfile = ({ id, first_name, last_name, badge_number, email, role, grade, avatar_url, created_at, totp_active }) =>
  ({ id, first_name, last_name, badge_number, email, role, grade, avatar_url, created_at, totp_active: totp_active === true });

// Changement de mot de passe par l'agent lui-même (page Mon profil) :
// l'ancien mot de passe doit être confirmé avant d'enregistrer le nouveau.
export const changePassword = async (userId, oldPassword, newPassword) => {
  const result = await db.query(
    'SELECT password_hash FROM app_user WHERE id = $1 AND is_active = true',
    [userId]
  );
  if (result.rows.length === 0) {
    throw new Error('INVALID_CREDENTIALS');
  }
  if (!result.rows[0].password_hash) {
    throw new Error('NO_PASSWORD');
  }

  const isPasswordValid = await bcrypt.compare(oldPassword, result.rows[0].password_hash);
  if (!isPasswordValid) {
    throw new Error('WRONG_PASSWORD');
  }

  const newHash = await bcrypt.hash(newPassword, 10);
  // Révoque aussi les autres sessions au moment d'enregistrer le nouveau mot de passe.
  await db.query(
    'UPDATE app_user SET password_hash = $1, session_version = session_version + 1 WHERE id = $2',
    [newHash, userId]
  );
  return { message: 'Mot de passe mis à jour' };
};

// Photo de profil de l'agent connecté. Le fichier précédent est supprimé.
export const setAvatar = async (userId, contentType, data) => {
  if (!isImage(contentType, data)) {
    throw new Error('INVALID_IMAGE');
  }

  const current = await userModel.findById(userId);
  if (!current || !current.is_active) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const fileName = `${userId}-${Date.now()}.${AVATAR_TYPES[contentType]}`;
  await mkdir(AVATARS_DIR, { recursive: true });
  await writeFile(path.join(AVATARS_DIR, fileName), data);

  const user = await userModel.setAvatar(userId, `${AVATARS_URL}/${fileName}`);
  await removeAvatarFile(current.avatar_url);
  return publicProfile(user);
};

export const removeAvatar = async (userId) => {
  const current = await userModel.findById(userId);
  if (!current || !current.is_active) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const user = await userModel.setAvatar(userId, null);
  await removeAvatarFile(current.avatar_url);
  return publicProfile(user);
};

async function removeAvatarFile(avatarUrl) {
  if (!avatarUrl?.startsWith(`${AVATARS_URL}/`)) return;
  // basename : le nom vient de la base, on refuse tout chemin qui sortirait du dossier
  await unlink(path.join(AVATARS_DIR, path.basename(avatarUrl))).catch(() => {});
}
