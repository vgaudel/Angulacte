import { IJwtPayload, Role } from '../model/IAuth';

// ─────────────────────────────────────────────────────────────────────────────
// OUTIL DE TEST : fabrique un FAUX token JWT
// ─────────────────────────────────────────────────────────────────────────────
// Un JWT a la forme "entête.payload.signature". Côté Angular, seul le PAYLOAD est
// lu (AuthService.decodePayload) : la signature n'est vérifiée que par le serveur.
// Un token « bidon » dont le payload est correct suffit donc pour les tests.
//
// Utilisé uniquement par les fichiers *.spec.ts : jamais par l'application.
// ─────────────────────────────────────────────────────────────────────────────
export function fauxToken(username = 'alice', role: Role = 'user', expireDansSecondes = 3600): string {
    const maintenant = Math.floor(Date.now() / 1000); // les dates JWT sont en secondes
    const payload: IJwtPayload = {
        sub: '7',
        username,
        role,
        iat: maintenant,
        exp: maintenant + expireDansSecondes, // négatif → token déjà expiré
    };
    return `entete.${btoa(JSON.stringify(payload))}.signature`;
}
