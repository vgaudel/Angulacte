// Évènement tel que renvoyé par le backend Express-API-REST-Evenements.
// Les noms des propriétés doivent être EXACTEMENT ceux du JSON reçu
// (d'où `email_organisateur` en snake_case).
export interface IEvenement {
    id: string;
    titre: string;
    // Date ISO 8601 ("2026-12-08" ou "2026-12-08T18:30").
    // C'est une string car JSON n'a pas de type Date. Pour l'afficher :
    //   {{ evenement.date | date:'dd/MM/yyyy HH:mm' }}
    date: string;
    email_organisateur: string;
}

// Données à envoyer pour créer ou modifier un évènement : tout SAUF l'id,
// qui est toujours généré par le serveur.
export type IEvenementSaisie = Omit<IEvenement, 'id'>;

