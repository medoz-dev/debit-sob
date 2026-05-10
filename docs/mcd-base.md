# Modèle Conceptuel de Données (MCD) - Inventaire Pro

Ce schéma représente l'organisation logique des informations dans la base de données, utilisant les cardinalités standard 1:N pour démontrer la robustesse du système.

## 1. Schéma Conceptuel (Notation Mermaid)

```mermaid
erDiagram
    %% --- RELATIONS AVEC CARDINALITÉS 1:N ---
    
    UTILISATEUR ||--o{ GERANT : "1 à N (emploie)"
    UTILISATEUR ||--o{ BOISSON : "1 à N (possède)"
    UTILISATEUR ||--o{ INVENTAIRE : "1 à N (archive)"
    GERANT ||--o{ INVENTAIRE : "1 à N (est responsable de)"

    %% --- DÉFINITION DES ENTITÉS ---

    UTILISATEUR {
        string uid PK "ID Unique Firebase"
        string email "Identifiant de connexion"
        string raison_sociale "Nom de l'établissement"
        timestamp fin_abonnement "Echéance du contrat"
        boolean est_verrouille "Etat de sécurité"
        int echecs_connexion "Compteur sécurité"
    }

    GERANT {
        string id_gerant PK "Code interne unique"
        string nom_complet "Identité du gérant"
        string contact_mobile "Téléphone"
        date date_embauche "Ancienneté"
    }

    BOISSON {
        string libelle_boisson PK "Désignation du produit"
        float prix_unitaire_vente "Tarif appliqué"
        string categorie "Type (casier/carton)"
        int capacite_emballage "Nombre de trous"
    }

    INVENTAIRE {
        string verif_id PK "Identifiant de certification"
        date date_operation "Date du point"
        string id_gerant_responsable FK "Lien ID Gérant"
        string identite_gerant "Nom au moment du point"
        float solde_theorique "Vente attendue"
        float ecart_final "Résultat (Surplus/Manquant)"
    }
```

---

## 2. Explication des Relations et Cardinalités

1.  **Relation UTILISATEUR - GERANT (1:N)** : Un établissement (1) emploie plusieurs gérants (N). La base garantit que les profils des employés sont rattachés de manière unique à leur employeur.
2.  **Relation UTILISATEUR - BOISSON (1:N)** : Chaque promoteur définit son propre catalogue de produits. Cela assure la confidentialité des prix de vente.
3.  **Relation UTILISATEUR - INVENTAIRE (1:N)** : L'archive Cloud stocke l'historique complet des bilans générés par l'établissement.
4.  **Relation GERANT - INVENTAIRE (1:N)** : C'est le pilier de la traçabilité. Chaque inventaire est "marqué" par l'ID du gérant responsable, rendant toute modification ou erreur imputable à une personne précise.

---

*Ce modèle garantit une intégrité totale des données et une sécurité par cloisonnement.*
