// ─────────────────────────────────────────────────────────────────────────────
// TYPES DE L'AUTHENTIFICATION
// ─────────────────────────────────────────────────────────────────────────────
// Ils décrivent EXACTEMENT les données échangées avec le backend
// Express-API-REST-Evenements (routes /auth/...). Un décalage de nom ici
// (ex. `user` au lieu de `utilisateur`) donnerait des `undefined` difficiles à trouver.
// ─────────────────────────────────────────────────────────────────────────────

// Type « union » : un rôle ne peut valoir QUE 'user' ou 'admin'.
export type Role = 'user' | 'admin';

// Utilisateur tel que le renvoie le serveur : jamais de mot de passe, ni de hash.
export interface IPublicUser {
    id: string;
    username: string;
    role: Role;
}

// Corps de POST /auth/login et de POST /auth/register.
export interface ICredentials {
    username: string;
    password: string;
}

// Réponse de POST /auth/login.
export interface ILoginResponse {
    token: string;
    user: IPublicUser;
}

// Contenu (« payload ») d'un token JWT émis par le backend.
// Le token est SIGNÉ mais pas CHIFFRÉ : le navigateur peut le lire, pas le modifier.
export interface IJwtPayload {
    sub: string;      // « subject » : l'id de l'utilisateur (convention JWT)
    username: string;
    role: Role;
    iat: number;      // date d'émission
    exp: number;      // date d'expiration
    // iat et exp sont en SECONDES depuis le 1er janvier 1970
    // (et non en millisecondes, comme Date.now()).
}
